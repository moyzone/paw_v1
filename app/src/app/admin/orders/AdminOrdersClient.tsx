"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  IndianRupee,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import type { OrderDTO } from "@/lib/orders";
import {
  COURIERS,
  DEFAULT_COURIER_NAME,
  findCourierByName,
  getOrderStatusLabel,
  resolveTrackingUrl,
} from "@/lib/couriers";

interface OrderStats {
  paidOrders: number;
  revenueInr: number;
  toFulfill: number;
  shippedOrDelivered: number;
  duplicateAlerts: number;
  failedPayments: number;
}

interface AdminOrdersClientProps {
  initialOrders: OrderDTO[];
  initialStats: OrderStats;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

const ORDER_STATUS_STYLES: Record<string, string> = {
  PENDING_PAYMENT: "bg-gray-100 text-gray-700",
  CONFIRMED: "bg-blue-100 text-blue-800",
  PACKED: "bg-indigo-100 text-indigo-800",
  SHIPPED: "bg-amber-100 text-amber-900",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-700",
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-700",
  REFUNDED: "bg-purple-100 text-purple-800",
};

const PAYMENT_TX_STYLES: Record<string, string> = {
  SUCCESS: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-700",
  DUPLICATE: "bg-red-600 text-white",
  SIGNATURE_MISMATCH: "bg-red-100 text-red-700",
  REFUND_INITIATED: "bg-purple-100 text-purple-800",
  REFUNDED: "bg-purple-200 text-purple-900",
  REFUND_FAILED: "bg-red-100 text-red-700",
};

const OTHER_COURIER_VALUE = "__OTHER__";

export default function AdminOrdersClient({
  initialOrders,
  initialStats,
}: AdminOrdersClientProps) {
  const [orders, setOrders] = useState<OrderDTO[]>(initialOrders);
  const [stats, setStats] = useState<OrderStats>(initialStats);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Selected order modal state
  const [selectedOrder, setSelectedOrder] = useState<OrderDTO | null>(null);
  const [orderStatus, setOrderStatus] = useState("CONFIRMED");
  const [selectedCourier, setSelectedCourier] = useState<string>(DEFAULT_COURIER_NAME);
  const [customCourierName, setCustomCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [customTrackingUrl, setCustomTrackingUrl] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (
      nextSearch = search,
      nextStatus = statusFilter,
      nextPayment = paymentFilter,
      nextAlerts = alertsOnly
    ) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextSearch.trim()) params.set("search", nextSearch.trim());
        if (nextStatus !== "ALL") params.set("status", nextStatus);
        if (nextPayment !== "ALL") params.set("payment", nextPayment);
        if (nextAlerts) params.set("alerts", "true");

        const res = await fetch(`/api/admin/orders?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setBanner({ type: "err", text: data.error || "Failed to load orders." });
          return;
        }
        setOrders(data.orders || []);
        if (data.stats) setStats(data.stats);
      } catch {
        setBanner({ type: "err", text: "Network error while loading orders." });
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, paymentFilter, alertsOnly]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders(search, statusFilter, paymentFilter, alertsOnly);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, paymentFilter, alertsOnly, fetchOrders]);

  const openManageModal = (order: OrderDTO, presetStatus?: string) => {
    setSelectedOrder(order);
    const initialStatus = presetStatus || order.orderStatus;
    setOrderStatus(initialStatus);

    const matched = findCourierByName(order.courierName);
    if (matched) {
      setSelectedCourier(matched.name);
      setCustomCourierName("");
      setCustomTrackingUrl("");
    } else if (order.courierName) {
      setSelectedCourier(OTHER_COURIER_VALUE);
      setCustomCourierName(order.courierName);
      setCustomTrackingUrl(order.trackingUrl || "");
    } else {
      // Default to DTDC (used for ~90% of shipments)
      setSelectedCourier(DEFAULT_COURIER_NAME);
      setCustomCourierName("");
      setCustomTrackingUrl("");
    }

    setTrackingNumber(order.trackingNumber || "");
    setAdminNotes(order.adminNotes || "");
    setNotifyCustomer(true);
    setModalError(null);
  };

  const handleQuickStatus = async (order: OrderDTO, nextStatus: "PACKED" | "DELIVERED") => {
    setBanner(null);
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderStatus: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error || "Failed to update status." });
      return;
    }
    setBanner({
      type: "ok",
      text: `Marked ${order.orderNumber} as ${getOrderStatusLabel(nextStatus)}.`,
    });
    await fetchOrders();
  };

  const handleResolveDuplicateAlert = async (order: OrderDTO) => {
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolveDuplicateAlert: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setModalError(data.error || "Could not clear duplicate alert.");
      return;
    }
    setSelectedOrder(data.order);
    setBanner({ type: "ok", text: `Cleared duplicate alert on ${order.orderNumber}.` });
    await fetchOrders();
  };

  const effectiveCourierName =
    selectedCourier === OTHER_COURIER_VALUE ? customCourierName.trim() : selectedCourier;

  const previewTrackingUrl = resolveTrackingUrl(
    effectiveCourierName,
    trackingNumber,
    selectedCourier === OTHER_COURIER_VALUE ? customTrackingUrl : null
  );

  const needsShippingDetails = orderStatus === "SHIPPED" || orderStatus === "DELIVERED";

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setModalError(null);

    if (orderStatus === "SHIPPED") {
      if (!effectiveCourierName) {
        setModalError("Please select a shipper/courier.");
        return;
      }
      if (!trackingNumber.trim()) {
        setModalError("Please enter the Tracking ID / AWB number to mark this order as Shipped.");
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus,
          courierName: needsShippingDetails || trackingNumber.trim() ? effectiveCourierName || null : null,
          trackingNumber: trackingNumber.trim() || null,
          trackingUrl:
            selectedCourier === OTHER_COURIER_VALUE
              ? customTrackingUrl.trim() || null
              : previewTrackingUrl,
          adminNotes,
          notifyCustomer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Could not update order.");
        return;
      }

      setSelectedOrder(null);
      setBanner({
        type: "ok",
        text: `Updated ${data.order.orderNumber} → ${getOrderStatusLabel(data.order.orderStatus)}${
          data.order.trackingNumber
            ? ` (${data.order.courierName} · ${data.order.trackingNumber})`
            : ""
        }.`,
      });
      await fetchOrders();
    } catch {
      setModalError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Orders Management</h1>
          <p className="text-sm text-secondary mt-1">
            Move orders from Received → Packed → Shipped, assign DTDC / Blue Dart / courier, and
            attach live tracking IDs.
          </p>
        </div>

        <button
          onClick={() => fetchOrders()}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-theme bg-white text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Paid Revenue</span>
            <IndianRupee size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{formatInr(stats.revenueInr)}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Paid Orders</span>
            <ShoppingBag size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-green-700">{stats.paidOrders}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>To Pack / Ship</span>
            <Clock size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-blue-700">{stats.toFulfill}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Shipped / Delivered</span>
            <Truck size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{stats.shippedOrDelivered}</p>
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

      {/* Duplicate Payment Warning Banner */}
      {stats.duplicateAlerts > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-300 text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold">
                {stats.duplicateAlerts} Possible Double-Payment Alert
                {stats.duplicateAlerts > 1 ? "s" : ""} Detected
              </p>
              <p className="text-xs text-red-800 mt-0.5">
                Review the flagged order(s) and Payment Audit Log before shipping or refunding in
                Razorpay Dashboard.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setAlertsOnly(true);
              setPaymentFilter("ALL");
              setStatusFilter("ALL");
            }}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition cursor-pointer shrink-0"
          >
            Filter Alerts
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
            placeholder="Search by Order #, customer, email, phone, pay_... / rfnd_..., or tracking ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <button
          type="button"
          onClick={() => setAlertsOnly((prev) => !prev)}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-medium transition cursor-pointer ${
            alertsOnly
              ? "bg-red-600 text-white border-red-600"
              : "bg-white border-theme text-secondary hover:text-black"
          }`}
        >
          <AlertTriangle size={15} />
          Issues ({stats.duplicateAlerts + stats.failedPayments})
        </button>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="ALL">All Payments</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="ALL">All Order Statuses</option>
          <option value="CONFIRMED">Order Received</option>
          <option value="PACKED">Packed</option>
          <option value="SHIPPED">Shipped</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="PENDING_PAYMENT">Awaiting Payment</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-theme rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-theme bg-gray-50 text-xs uppercase tracking-wider text-secondary">
                <th className="py-3.5 px-4 font-semibold">Order</th>
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Items</th>
                <th className="py-3.5 px-4 font-semibold">Amount</th>
                <th className="py-3.5 px-4 font-semibold">Payment</th>
                <th className="py-3.5 px-4 font-semibold">Status &amp; Tracking</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-secondary">
                    No orders match the current filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);
                  const liveTrackUrl = resolveTrackingUrl(
                    order.courierName,
                    order.trackingNumber,
                    order.trackingUrl
                  );

                  return (
                    <tr key={order.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-4 px-4 whitespace-nowrap">
                        <p className="font-bold">{order.orderNumber}</p>
                        <p className="text-xs text-secondary">
                          {new Date(order.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-semibold">{order.customerName}</p>
                        <p className="text-xs text-secondary">{order.customerEmail}</p>
                        <p className="text-xs text-secondary">
                          {order.shippingCity}, {order.shippingState} ({order.shippingPincode})
                        </p>
                      </td>

                      <td className="py-4 px-4 text-xs text-secondary">
                        <p className="font-semibold text-black mb-0.5">{totalQty} item(s)</p>
                        {order.items.slice(0, 2).map((item) => (
                          <p key={item.id} className="truncate max-w-[180px]">
                            {item.name} × {item.quantity}
                          </p>
                        ))}
                        {order.items.length > 2 && <p>+{order.items.length - 2} more</p>}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <p className="font-bold">{formatInr(order.totalInr)}</p>
                        <p className="text-[11px] text-secondary">
                          {order.shippingInr === 0 ? "Free ship" : `+₹${order.shippingInr} ship`}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              PAYMENT_STATUS_STYLES[order.paymentStatus] || "bg-gray-100"
                            }`}
                          >
                            {order.paymentStatus === "PAID" && <CheckCircle2 size={12} />}
                            {order.paymentStatus}
                          </span>
                          {order.hasDuplicateAlert && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                              <AlertTriangle size={10} /> DOUBLE PAY ALERT
                            </span>
                          )}
                          {order.paymentTransactions.length > 0 && (
                            <span className="text-[11px] text-secondary">
                              {order.paymentTransactions.length} payment{" "}
                              {order.paymentTransactions.length === 1 ? "log" : "logs"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                            ORDER_STATUS_STYLES[order.orderStatus] || "bg-gray-100"
                          }`}
                        >
                          {getOrderStatusLabel(order.orderStatus)}
                        </span>
                        {order.trackingNumber && (
                          <div className="mt-1 text-[11px] text-secondary">
                            <span className="font-semibold text-black">
                              {order.courierName}:
                            </span>{" "}
                            {liveTrackUrl ? (
                              <a
                                href={liveTrackUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:text-black inline-flex items-center gap-0.5"
                              >
                                {order.trackingNumber} <ExternalLink size={10} />
                              </a>
                            ) : (
                              order.trackingNumber
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {order.paymentStatus === "PAID" &&
                            order.orderStatus === "CONFIRMED" && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatus(order, "PACKED")}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition cursor-pointer"
                              >
                                Mark Packed
                              </button>
                            )}

                          {order.paymentStatus === "PAID" &&
                            (order.orderStatus === "CONFIRMED" ||
                              order.orderStatus === "PACKED") && (
                              <button
                                type="button"
                                onClick={() => openManageModal(order, "SHIPPED")}
                                className="px-2.5 py-1.5 rounded-lg bg-black text-white text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                              >
                                Ship &amp; Track
                              </button>
                            )}

                          {order.orderStatus === "SHIPPED" && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(order, "DELIVERED")}
                              className="px-2.5 py-1.5 rounded-lg bg-green-50 text-green-800 border border-green-200 text-xs font-semibold hover:bg-green-100 transition cursor-pointer"
                            >
                              Mark Delivered
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openManageModal(order)}
                            className="px-3 py-1.5 rounded-lg border border-theme text-xs font-semibold hover:bg-gray-100 transition cursor-pointer"
                          >
                            Details
                          </button>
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

      {/* Manage / Ship Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-theme max-w-2xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-theme pb-4">
              <div>
                <h2 className="text-lg font-bold">Order {selectedOrder.orderNumber}</h2>
                <p className="text-xs text-secondary mt-0.5">
                  Razorpay Order: {selectedOrder.razorpayOrderId}
                  {selectedOrder.razorpayPaymentId &&
                    ` · Payment: ${selectedOrder.razorpayPaymentId}`}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Customer & Address Summary */}
            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-gray-50 p-4 rounded-xl border border-theme">
              <div>
                <p className="font-bold uppercase tracking-wider text-secondary mb-1">
                  Customer
                </p>
                <p className="font-semibold text-sm text-black">{selectedOrder.customerName}</p>
                <p>{selectedOrder.customerEmail}</p>
                <p>{selectedOrder.customerPhone}</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-secondary mb-1">
                  Shipping Address
                </p>
                <p className="font-semibold text-black">{selectedOrder.shippingFullName}</p>
                <p>
                  {selectedOrder.shippingLine1}
                  {selectedOrder.shippingLine2 ? `, ${selectedOrder.shippingLine2}` : ""}
                </p>
                <p>
                  {selectedOrder.shippingCity}, {selectedOrder.shippingState} -{" "}
                  {selectedOrder.shippingPincode}
                </p>
                <p>Phone: {selectedOrder.shippingPhone}</p>
              </div>
            </div>

            {/* Line Items */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-secondary mb-2 flex items-center gap-1.5">
                <Package size={14} /> Line Items
              </p>
              <div className="border border-theme rounded-xl divide-y divide-gray-100 text-sm">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-secondary">
                        {item.sku} · {item.volume} · Qty {item.quantity} ×{" "}
                        {formatInr(item.unitPriceInr)}
                      </p>
                    </div>
                    <p className="font-bold">{formatInr(item.lineTotalInr)}</p>
                  </div>
                ))}
                <div className="p-3 bg-gray-50 flex justify-between font-bold">
                  <span>
                    Total (Shipping:{" "}
                    {selectedOrder.shippingInr === 0
                      ? "FREE"
                      : formatInr(selectedOrder.shippingInr)}
                    )
                  </span>
                  <span>{formatInr(selectedOrder.totalInr)}</span>
                </div>
              </div>
            </div>

            {/* Duplicate Alert Box */}
            {selectedOrder.hasDuplicateAlert && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-sm">Duplicate / Double Payment Alert</p>
                      <p className="whitespace-pre-line">
                        {selectedOrder.duplicateNote ||
                          "Multiple distinct Razorpay payments were received for this same order."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResolveDuplicateAlert(selectedOrder)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-800 text-xs font-semibold hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            )}

            {/* Payment & Refund Audit Log */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1.5">
                  <CreditCard size={14} /> Payment &amp; Refund Audit Trail (
                  {selectedOrder.paymentTransactions.length})
                </p>
                <a
                  href={`https://dashboard.razorpay.com/app/orders/${encodeURIComponent(
                    selectedOrder.razorpayOrderId
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold underline inline-flex items-center gap-1"
                >
                  Open Order in Razorpay <ExternalLink size={11} />
                </a>
              </div>

              {selectedOrder.paymentTransactions.length === 0 ? (
                <p className="text-xs text-secondary bg-gray-50 border border-theme rounded-xl p-3">
                  No payment events logged yet for this order.
                  {selectedOrder.paymentFailureReason && (
                    <span className="block text-red-700 mt-1">
                      Last failure note: {selectedOrder.paymentFailureReason}
                    </span>
                  )}
                </p>
              ) : (
                <div className="border border-theme rounded-xl divide-y divide-gray-100 text-xs max-h-56 overflow-y-auto">
                  {selectedOrder.paymentTransactions.map((tx) => (
                    <div key={tx.id} className="p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              PAYMENT_TX_STYLES[tx.status] || "bg-gray-100"
                            }`}
                          >
                            {tx.status}
                          </span>
                          <span className="font-semibold text-black">{tx.eventType}</span>
                          <span className="text-secondary">via {tx.source}</span>
                        </div>
                        <span className="text-secondary">
                          {new Date(tx.createdAt).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "medium",
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-secondary">
                        {tx.amountPaise > 0 && (
                          <span>
                            Amount:{" "}
                            <strong className="text-black">
                              {formatInr(Math.round(tx.amountPaise / 100))}
                            </strong>
                          </span>
                        )}
                        {tx.method && (
                          <span>
                            Method:{" "}
                            <strong className="text-black uppercase">{tx.method}</strong>
                            {tx.bankOrVpa ? ` (${tx.bankOrVpa})` : ""}
                          </span>
                        )}
                        {tx.razorpayPaymentId && (
                          <a
                            href={`https://dashboard.razorpay.com/app/payments/${encodeURIComponent(
                              tx.razorpayPaymentId
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-black font-mono underline inline-flex items-center gap-0.5"
                          >
                            {tx.razorpayPaymentId} <ExternalLink size={10} />
                          </a>
                        )}
                        {tx.razorpayRefundId && (
                          <span className="text-purple-800 font-mono font-semibold">
                            Refund: {tx.razorpayRefundId}
                          </span>
                        )}
                      </div>

                      {(tx.errorDescription || tx.errorCode || tx.errorStep) && (
                        <p className="text-red-700 bg-red-50 rounded-lg px-2.5 py-1.5">
                          {tx.errorCode && <strong>[{tx.errorCode}] </strong>}
                          {tx.errorDescription}
                          {tx.errorStep && ` · step: ${tx.errorStep}`}
                          {tx.errorSource && ` · source: ${tx.errorSource}`}
                          {tx.errorReason && ` · reason: ${tx.errorReason}`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {modalError}
              </div>
            )}

            {/* Fulfillment Form */}
            <form onSubmit={handleSaveOrder} className="space-y-4">
              {/* Visual Status Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
                  Order Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { value: "CONFIRMED", label: "Order Received" },
                      { value: "PACKED", label: "Packed" },
                      { value: "SHIPPED", label: "Shipped" },
                      { value: "DELIVERED", label: "Delivered" },
                      { value: "CANCELLED", label: "Cancelled" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setOrderStatus(opt.value)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        orderStatus === opt.value
                          ? "bg-black text-white border-black"
                          : "bg-white border-theme text-secondary hover:text-black hover:bg-gray-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shipper & Tracking Section (highlighted when Shipped/Delivered) */}
              <div
                className={`p-4 rounded-xl border space-y-3.5 transition ${
                  orderStatus === "SHIPPED"
                    ? "bg-amber-50/50 border-black"
                    : "bg-gray-50 border-theme"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Truck size={14} /> Shipper &amp; Live Tracking
                  </p>
                  {orderStatus === "SHIPPED" && (
                    <span className="text-[11px] font-semibold text-amber-800">
                      Required for Shipped status
                    </span>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Shipper / Courier {orderStatus === "SHIPPED" && "*"}
                    </label>
                    <select
                      value={selectedCourier}
                      onChange={(e) => setSelectedCourier(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                    >
                      {COURIERS.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                          {c.name === DEFAULT_COURIER_NAME ? " (Default)" : ""}
                        </option>
                      ))}
                      <option value={OTHER_COURIER_VALUE}>Other Courier...</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Tracking ID / AWB Number {orderStatus === "SHIPPED" && "*"}
                    </label>
                    <input
                      type="text"
                      required={orderStatus === "SHIPPED"}
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g. D123456789"
                      className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                    />
                  </div>
                </div>

                {selectedCourier === OTHER_COURIER_VALUE && (
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Custom Courier Name *
                      </label>
                      <input
                        type="text"
                        required={orderStatus === "SHIPPED"}
                        value={customCourierName}
                        onChange={(e) => setCustomCourierName(e.target.value)}
                        placeholder="e.g. Professional Couriers"
                        className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Custom Tracking URL (optional)
                      </label>
                      <input
                        type="url"
                        value={customTrackingUrl}
                        onChange={(e) => setCustomTrackingUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                      />
                    </div>
                  </div>
                )}

                {previewTrackingUrl && (
                  <div className="text-xs bg-white border border-theme rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-secondary truncate">
                      Customer live link:{" "}
                      <strong className="text-black">{previewTrackingUrl}</strong>
                    </span>
                    <a
                      href={previewTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-black underline shrink-0"
                    >
                      Test <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Optional internal note..."
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>

              {orderStatus === "SHIPPED" && (
                <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyCustomer}
                    onChange={(e) => setNotifyCustomer(e.target.checked)}
                  />
                  Email live tracking link to {selectedOrder.customerEmail}
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-theme">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-xl border border-theme text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-black text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Order Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

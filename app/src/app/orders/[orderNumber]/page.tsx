import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Clock, MapPin, Package, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getOrderStatusLabel } from "@/lib/couriers";
import { serializeOrder } from "@/lib/orders";
import OrderTrackingCard from "../../Components/OrderTrackingCard";

export const dynamic = "force-dynamic";

interface OrderPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ paid?: string; pid?: string }>;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: OrderPageProps) {
  const { orderNumber } = await params;
  const query = await searchParams;

  const [currentUser, dbOrder] = await Promise.all([
    getCurrentUser(),
    prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    }),
  ]);

  if (!dbOrder) {
    notFound();
  }

  // Access control: owner, admin, or guest presenting the matching razorpayPaymentId
  const isOwner = Boolean(currentUser && dbOrder.userId === currentUser.id);
  const isAdmin = currentUser?.role === "ADMIN";
  const hasMatchingPaymentId = Boolean(
    query.pid && dbOrder.razorpayPaymentId && query.pid === dbOrder.razorpayPaymentId
  );

  if (!isOwner && !isAdmin && !hasMatchingPaymentId) {
    redirect(`/login?next=${encodeURIComponent(`/orders/${orderNumber}`)}`);
  }

  const order = serializeOrder(dbOrder);
  const isPaid = order.paymentStatus === "PAID";

  return (
    <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Confirmation Header */}
        <div className="bg-white border border-theme rounded-2xl p-8 text-center">
          {isPaid ? (
            <CheckCircle2 size={48} className="mx-auto text-green-600 mb-3" />
          ) : order.paymentStatus === "FAILED" ? (
            <XCircle size={48} className="mx-auto text-red-600 mb-3" />
          ) : (
            <Clock size={48} className="mx-auto text-amber-500 mb-3" />
          )}

          <h1 className="text-3xl font-extrabold mb-2">
            {query.paid === "1" && isPaid
              ? "Thank You! Order Confirmed"
              : `Order ${order.orderNumber}`}
          </h1>
          <p className="text-secondary text-sm max-w-md mx-auto">
            {isPaid
              ? `We've received your payment of ${formatInr(order.totalInr)} and sent a confirmation to ${order.customerEmail}.`
              : "This order has not been paid yet."}
          </p>

          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-full bg-gray-100 font-semibold">
              Order #: {order.orderNumber}
            </span>
            <span
              className={`px-3 py-1.5 rounded-full font-semibold ${
                order.orderStatus === "CANCELLED"
                  ? "bg-red-100 text-red-700"
                  : isPaid
                  ? "bg-green-100 text-green-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Status: {getOrderStatusLabel(order.orderStatus)}
            </span>
            {order.razorpayPaymentId && (
              <span className="px-3 py-1.5 rounded-full bg-gray-100 text-secondary">
                Payment ID: {order.razorpayPaymentId}
              </span>
            )}
          </div>
        </div>

        {/* Visual Progress & Live Courier Tracking */}
        {isPaid && (
          <OrderTrackingCard
            orderStatus={order.orderStatus}
            courierName={order.courierName}
            trackingNumber={order.trackingNumber}
            trackingUrl={order.trackingUrl}
          />
        )}

        {/* Order Items */}
        <div className="bg-white border border-theme rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Package size={18} />
            <h2 className="text-lg font-bold">Items Ordered</h2>
          </div>

          <div className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <div key={item.id} className="py-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl border border-theme bg-white flex items-center justify-center p-1.5 shrink-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-auto object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{item.name}</p>
                  <p className="text-xs text-secondary">
                    {item.volume} · SKU: {item.sku} · Qty: {item.quantity}
                  </p>
                  <p className="text-xs text-secondary mt-0.5">
                    {formatInr(item.unitPriceInr)} each
                  </p>
                </div>
                <p className="font-bold text-sm">{formatInr(item.lineTotalInr)}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-theme space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-secondary">Subtotal</span>
              <span>{formatInr(order.subtotalInr)}</span>
            </div>
            {order.savingsInr > 0 && (
              <div className="flex justify-between text-green-700 text-xs font-medium">
                <span>Savings</span>
                <span>-{formatInr(order.savingsInr)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-secondary">Shipping</span>
              <span>{order.shippingInr === 0 ? "FREE" : formatInr(order.shippingInr)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold pt-2 border-t border-theme">
              <span>Total Paid</span>
              <span>{formatInr(order.totalInr)}</span>
            </div>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="bg-white border border-theme rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <MapPin size={18} />
            <h2 className="text-lg font-bold">Delivery Address</h2>
          </div>
          <p className="font-semibold text-sm">{order.shippingFullName}</p>
          <p className="text-sm text-secondary mt-1">
            {order.shippingLine1}
            {order.shippingLine2 ? `, ${order.shippingLine2}` : ""}
          </p>
          <p className="text-sm text-secondary">
            {order.shippingCity}, {order.shippingState} - {order.shippingPincode},{" "}
            {order.shippingCountry}
          </p>
          <p className="text-xs text-secondary mt-2">
            Phone: {order.shippingPhone} · Email: {order.customerEmail}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/Products"
            className="px-6 py-3 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90 transition"
          >
            Continue Shopping
          </Link>
          {currentUser && (
            <Link
              href="/account"
              className="px-6 py-3 rounded-full border border-theme bg-white text-sm font-semibold hover:bg-gray-50 transition"
            >
              View My Orders
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

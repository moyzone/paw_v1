import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getCurrentUser } from "@/lib/auth";
import { resolveTrackingUrl } from "@/lib/couriers";
import { serializeOrder } from "@/lib/orders";
import { sendOrderShippedEmail } from "@/lib/email";
import { adminUpdateOrderSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (user.role !== "ADMIN") {
    return {
      error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }),
    };
  }
  return { user };
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = adminUpdateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update data" },
        { status: 400 }
      );
    }

    const { notifyCustomer, resolveDuplicateAlert, ...updateFields } = parsed.data;

    const nextStatus = updateFields.orderStatus ?? existing.orderStatus;
    const nextCourier =
      updateFields.courierName !== undefined
        ? updateFields.courierName
        : existing.courierName;
    const nextTrackingNumber =
      updateFields.trackingNumber !== undefined
        ? updateFields.trackingNumber
        : existing.trackingNumber;

    // Enforce courier + tracking ID whenever marking an order as Shipped
    if (nextStatus === "SHIPPED") {
      if (!nextCourier || !nextCourier.trim()) {
        return NextResponse.json(
          { error: "Please select a courier/shipper before marking this order as Shipped." },
          { status: 400 }
        );
      }
      if (!nextTrackingNumber || !nextTrackingNumber.trim()) {
        return NextResponse.json(
          { error: "Please enter the Tracking ID / AWB number before marking this order as Shipped." },
          { status: 400 }
        );
      }
    }

    // Auto-generate the courier's official live tracking URL unless a custom URL is explicitly provided
    const resolvedUrl = resolveTrackingUrl(
      nextCourier,
      nextTrackingNumber,
      updateFields.trackingUrl
    );

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...updateFields,
        ...(nextCourier !== undefined ? { courierName: nextCourier } : {}),
        ...(nextTrackingNumber !== undefined ? { trackingNumber: nextTrackingNumber } : {}),
        ...(resolvedUrl !== null || updateFields.trackingUrl !== undefined
          ? { trackingUrl: resolvedUrl }
          : {}),
        ...(resolveDuplicateAlert ? { hasDuplicateAlert: false } : {}),
      },
      include: {
        items: true,
        paymentTransactions: { orderBy: { createdAt: "desc" } },
      },
    });

    // Send shipping notification email when marked SHIPPED with tracking details
    if (
      notifyCustomer &&
      updated.orderStatus === "SHIPPED" &&
      updated.courierName &&
      updated.trackingNumber
    ) {
      const appUrl = getAppUrl(request);
      const orderUrl = `${appUrl}/orders/${encodeURIComponent(updated.orderNumber)}${
        updated.razorpayPaymentId
          ? `?pid=${encodeURIComponent(updated.razorpayPaymentId)}`
          : ""
      }`;

      sendOrderShippedEmail({
        to: updated.customerEmail,
        customerName: updated.customerName,
        orderNumber: updated.orderNumber,
        courierName: updated.courierName,
        trackingNumber: updated.trackingNumber,
        trackingUrl: updated.trackingUrl,
        orderUrl,
      }).catch((err) => console.error("Shipping email error:", err));
    }

    return NextResponse.json({ order: serializeOrder(updated) });
  } catch (error) {
    console.error("Admin update order error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

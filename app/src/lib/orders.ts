import crypto from "crypto";
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  PaymentTransaction,
  PaymentTxSource,
  PaymentTxStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/auth";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { fetchRazorpayPaymentMeta } from "@/lib/razorpay";

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  sku: string;
  name: string;
  volume: string;
  image: string;
  unitPriceInr: number;
  unitMrpInr: number;
  quantity: number;
  lineTotalInr: number;
}

export interface PaymentTransactionDTO {
  id: string;
  orderId: string | null;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpayRefundId: string | null;
  eventType: string;
  status: PaymentTxStatus;
  source: PaymentTxSource;
  amountPaise: number;
  currency: string;
  method: string | null;
  bankOrVpa: string | null;
  errorCode: string | null;
  errorSource: string | null;
  errorStep: string | null;
  errorReason: string | null;
  errorDescription: string | null;
  isDuplicate: boolean;
  createdAt: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingFullName: string;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingCountry: string;
  subtotalInr: number;
  mrpTotalInr: number;
  savingsInr: number;
  shippingInr: number;
  totalInr: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  paymentFailureReason: string | null;
  hasDuplicateAlert: boolean;
  duplicateNote: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDTO[];
  paymentTransactions: PaymentTransactionDTO[];
}

export function serializePaymentTx(tx: PaymentTransaction): PaymentTransactionDTO {
  return {
    id: tx.id,
    orderId: tx.orderId,
    razorpayOrderId: tx.razorpayOrderId,
    razorpayPaymentId: tx.razorpayPaymentId,
    razorpayRefundId: tx.razorpayRefundId,
    eventType: tx.eventType,
    status: tx.status,
    source: tx.source,
    amountPaise: tx.amountPaise,
    currency: tx.currency,
    method: tx.method,
    bankOrVpa: tx.bankOrVpa,
    errorCode: tx.errorCode,
    errorSource: tx.errorSource,
    errorStep: tx.errorStep,
    errorReason: tx.errorReason,
    errorDescription: tx.errorDescription,
    isDuplicate: tx.isDuplicate,
    createdAt: tx.createdAt.toISOString(),
  };
}

export function serializeOrder(
  order: Order & { items: OrderItem[]; paymentTransactions?: PaymentTransaction[] }
): OrderDTO {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingFullName: order.shippingFullName,
    shippingPhone: order.shippingPhone,
    shippingLine1: order.shippingLine1,
    shippingLine2: order.shippingLine2,
    shippingCity: order.shippingCity,
    shippingState: order.shippingState,
    shippingPincode: order.shippingPincode,
    shippingCountry: order.shippingCountry,
    subtotalInr: order.subtotalInr,
    mrpTotalInr: order.mrpTotalInr,
    savingsInr: order.savingsInr,
    shippingInr: order.shippingInr,
    totalInr: order.totalInr,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    razorpayOrderId: order.razorpayOrderId,
    razorpayPaymentId: order.razorpayPaymentId,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    paymentFailureReason: order.paymentFailureReason,
    hasDuplicateAlert: order.hasDuplicateAlert,
    duplicateNote: order.duplicateNote,
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
    trackingUrl: order.trackingUrl,
    adminNotes: order.adminNotes,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      volume: item.volume,
      image: item.image,
      unitPriceInr: item.unitPriceInr,
      unitMrpInr: item.unitMrpInr,
      quantity: item.quantity,
      lineTotalInr: item.lineTotalInr,
    })),
    paymentTransactions: (order.paymentTransactions || []).map(serializePaymentTx),
  };
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `PAW-${y}${m}${d}-${rand}`;
}

export interface RecordPaymentTxInput {
  orderId?: string | null;
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  razorpayRefundId?: string | null;
  eventType: string;
  status: PaymentTxStatus;
  source: PaymentTxSource;
  amountPaise?: number;
  currency?: string;
  method?: string | null;
  bankOrVpa?: string | null;
  errorCode?: string | null;
  errorSource?: string | null;
  errorStep?: string | null;
  errorReason?: string | null;
  errorDescription?: string | null;
  isDuplicate?: boolean;
  rawPayload?: Prisma.InputJsonValue;
}

export async function recordPaymentTransaction(input: RecordPaymentTxInput) {
  return prisma.paymentTransaction.create({
    data: {
      orderId: input.orderId ?? null,
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId ?? null,
      razorpayRefundId: input.razorpayRefundId ?? null,
      eventType: input.eventType,
      status: input.status,
      source: input.source,
      amountPaise: input.amountPaise ?? 0,
      currency: input.currency ?? "INR",
      method: input.method ?? null,
      bankOrVpa: input.bankOrVpa ?? null,
      errorCode: input.errorCode ?? null,
      errorSource: input.errorSource ?? null,
      errorStep: input.errorStep ?? null,
      errorReason: input.errorReason ?? null,
      errorDescription: input.errorDescription ?? null,
      isDuplicate: input.isDuplicate ?? false,
      rawPayload: input.rawPayload,
    },
  });
}

/**
 * Idempotently marks an order PAID + CONFIRMED, logs the complete PaymentTransaction
 * audit record (including method/VPA/bank), detects true duplicate payments (multiple
 * distinct payment IDs on the same order), decrements stock once, clears cart, and emails receipt.
 */
export async function finalizePaidOrder(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
  source: PaymentTxSource;
  eventType: string;
  paymentMeta?: {
    amountPaise?: number;
    currency?: string;
    method?: string | null;
    bankOrVpa?: string | null;
    rawPayload?: Prisma.InputJsonValue;
  };
  request?: Request;
}): Promise<OrderDTO | null> {
  const existing = await prisma.order.findUnique({
    where: { razorpayOrderId: params.razorpayOrderId },
    include: {
      items: true,
      paymentTransactions: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!existing) return null;

  // Enrich with authoritative Razorpay payment details (method, VPA/card/bank, amount) when not already provided
  const fetchedMeta =
    params.paymentMeta?.method
      ? null
      : await fetchRazorpayPaymentMeta(params.razorpayPaymentId);

  const amountPaise =
    params.paymentMeta?.amountPaise ||
    fetchedMeta?.amountPaise ||
    existing.totalInr * 100;
  const currency = params.paymentMeta?.currency || fetchedMeta?.currency || "INR";
  const method = params.paymentMeta?.method ?? fetchedMeta?.method ?? null;
  const bankOrVpa = params.paymentMeta?.bankOrVpa ?? fetchedMeta?.bankOrVpa ?? null;
  const rawPayload = (params.paymentMeta?.rawPayload ??
    fetchedMeta?.raw ??
    undefined) as Prisma.InputJsonValue | undefined;

  // Case 1: Order is ALREADY PAID
  if (existing.paymentStatus === "PAID") {
    const isDifferentPaymentId =
      Boolean(existing.razorpayPaymentId) &&
      existing.razorpayPaymentId !== params.razorpayPaymentId;

    // Avoid duplicate audit entries for the exact same (paymentId, source, eventType) retry
    const alreadyLoggedSameEvent = await prisma.paymentTransaction.findFirst({
      where: {
        orderId: existing.id,
        razorpayPaymentId: params.razorpayPaymentId,
        source: params.source,
        eventType: params.eventType,
      },
    });

    if (isDifferentPaymentId) {
      // REAL DOUBLE PAYMENT on the exact same Razorpay Order!
      const duplicateNote = [
        existing.duplicateNote,
        `DOUBLE PAYMENT DETECTED: Extra payment ${params.razorpayPaymentId} received via ${params.source} while order was already paid via ${existing.razorpayPaymentId}. Review and refund extra payment in Razorpay Dashboard.`,
      ]
        .filter(Boolean)
        .join("\n");

      await prisma.$transaction([
        prisma.paymentTransaction.create({
          data: {
            orderId: existing.id,
            razorpayOrderId: params.razorpayOrderId,
            razorpayPaymentId: params.razorpayPaymentId,
            eventType: "DUPLICATE_PAYMENT",
            status: "DUPLICATE",
            source: params.source,
            amountPaise,
            currency,
            method,
            bankOrVpa,
            isDuplicate: true,
            errorDescription: `Duplicate payment received on already-paid order (primary payment: ${existing.razorpayPaymentId}).`,
            rawPayload,
          },
        }),
        prisma.order.update({
          where: { id: existing.id },
          data: {
            hasDuplicateAlert: true,
            duplicateNote,
          },
        }),
      ]);
    } else if (!alreadyLoggedSameEvent) {
      // Same paymentId confirmed again via webhook after client verify — log cleanly for audit trail
      await recordPaymentTransaction({
        orderId: existing.id,
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        eventType: params.eventType,
        status: "SUCCESS",
        source: params.source,
        amountPaise,
        currency,
        method,
        bankOrVpa,
        isDuplicate: false,
        rawPayload,
      });
    }

    const refreshed = await prisma.order.findUnique({
      where: { id: existing.id },
      include: {
        items: true,
        paymentTransactions: { orderBy: { createdAt: "desc" } },
      },
    });
    return refreshed ? serializeOrder(refreshed) : serializeOrder(existing);
  }

  // Case 2: First successful payment for this order
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: existing.id },
      data: {
        paymentStatus: "PAID",
        orderStatus: "CONFIRMED",
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature ?? existing.razorpaySignature,
        paidAt: new Date(),
        paymentFailureReason: null,
      },
      include: { items: true },
    });

    await tx.paymentTransaction.create({
      data: {
        orderId: order.id,
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        eventType: params.eventType,
        status: "SUCCESS",
        source: params.source,
        amountPaise,
        currency,
        method,
        bankOrVpa,
        isDuplicate: false,
        rawPayload,
      },
    });

    // Atomically decrement product stock (never dropping below 0)
    for (const item of order.items) {
      if (!item.productId) continue;
      const prod = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stock: true },
      });
      if (prod) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: Math.max(0, prod.stock - item.quantity) },
        });
      }
    }

    // Clear the logged-in user's cart
    if (order.userId) {
      await tx.cartItem.deleteMany({ where: { userId: order.userId } });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: {
        items: true,
        paymentTransactions: { orderBy: { createdAt: "desc" } },
      },
    });
  });

  // Best-effort confirmation email
  const appUrl = getAppUrl(params.request);
  const orderUrl = `${appUrl}/orders/${encodeURIComponent(updated.orderNumber)}?pid=${encodeURIComponent(
    params.razorpayPaymentId
  )}`;
  const shippingAddress = [
    updated.shippingFullName,
    updated.shippingLine1,
    updated.shippingLine2,
    `${updated.shippingCity}, ${updated.shippingState} - ${updated.shippingPincode}`,
    `Phone: ${updated.shippingPhone}`,
  ]
    .filter(Boolean)
    .join(", ");

  sendOrderConfirmationEmail({
    to: updated.customerEmail,
    customerName: updated.customerName,
    orderNumber: updated.orderNumber,
    totalInr: updated.totalInr,
    subtotalInr: updated.subtotalInr,
    shippingInr: updated.shippingInr,
    paymentId: params.razorpayPaymentId,
    shippingAddress,
    items: updated.items.map((i) => ({
      name: i.name,
      volume: i.volume,
      quantity: i.quantity,
      lineTotalInr: i.lineTotalInr,
    })),
    orderUrl,
  }).catch((err) => console.error("Confirmation email background error:", err));

  return serializeOrder(updated);
}

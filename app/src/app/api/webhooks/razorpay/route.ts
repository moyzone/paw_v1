import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { finalizePaidOrder, recordPaymentTransaction } from "@/lib/orders";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

interface RazorpayPaymentEntity {
  id?: string;
  order_id?: string;
  amount?: number;
  currency?: string;
  method?: string;
  vpa?: string;
  bank?: string;
  wallet?: string;
  card?: {
    network?: string;
    last4?: string;
  };
  error_code?: string;
  error_source?: string;
  error_step?: string;
  error_reason?: string;
  error_description?: string;
}

interface RazorpayRefundEntity {
  id?: string;
  payment_id?: string;
  amount?: number;
  currency?: string;
  status?: string;
}

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: { entity?: RazorpayPaymentEntity };
    refund?: { entity?: RazorpayRefundEntity };
  };
}

function extractBankOrVpa(p?: RazorpayPaymentEntity): string | null {
  if (!p) return null;
  if (p.vpa) return p.vpa;
  if (p.card?.network || p.card?.last4) {
    return `${p.card.network || "Card"}${p.card.last4 ? ` •••• ${p.card.last4}` : ""}`;
  }
  return p.bank || p.wallet || null;
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventName = event.event || "unknown";
    const paymentEntity = event.payload?.payment?.entity;
    const refundEntity = event.payload?.refund?.entity;

    // 1. Successful payment captured / order paid
    if (
      (eventName === "payment.captured" || eventName === "order.paid") &&
      paymentEntity?.order_id &&
      paymentEntity?.id
    ) {
      await finalizePaidOrder({
        razorpayOrderId: paymentEntity.order_id,
        razorpayPaymentId: paymentEntity.id,
        source: "WEBHOOK",
        eventType: eventName.toUpperCase().replace(".", "_"),
        paymentMeta: {
          amountPaise: paymentEntity.amount,
          currency: paymentEntity.currency || "INR",
          method: paymentEntity.method ?? null,
          bankOrVpa: extractBankOrVpa(paymentEntity),
          rawPayload: event as unknown as Prisma.InputJsonValue,
        },
        request,
      });
    }
    // 2. Payment failed — store full error breakdown & payment ID for refund follow-up
    else if (eventName === "payment.failed" && paymentEntity?.order_id) {
      const order = await prisma.order.findUnique({
        where: { razorpayOrderId: paymentEntity.order_id },
        select: { id: true, totalInr: true, paymentStatus: true },
      });

      await recordPaymentTransaction({
        orderId: order?.id ?? null,
        razorpayOrderId: paymentEntity.order_id,
        razorpayPaymentId: paymentEntity.id ?? null,
        eventType: "PAYMENT_FAILED",
        status: "FAILED",
        source: "WEBHOOK",
        amountPaise: paymentEntity.amount || (order ? order.totalInr * 100 : 0),
        currency: paymentEntity.currency || "INR",
        method: paymentEntity.method ?? null,
        bankOrVpa: extractBankOrVpa(paymentEntity),
        errorCode: paymentEntity.error_code ?? null,
        errorSource: paymentEntity.error_source ?? null,
        errorStep: paymentEntity.error_step ?? null,
        errorReason: paymentEntity.error_reason ?? null,
        errorDescription:
          paymentEntity.error_description || "Payment failed (Razorpay webhook).",
        rawPayload: event as unknown as Prisma.InputJsonValue,
      });

      if (order && order.paymentStatus === "PENDING") {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "FAILED",
            paymentFailureReason:
              paymentEntity.error_description || "Payment failed (webhook).",
          },
        });
      }
    }
    // 3. Refund lifecycle webhooks (refund.created, refund.processed, refund.failed)
    else if (
      (eventName === "refund.created" ||
        eventName === "refund.processed" ||
        eventName === "refund.failed") &&
      refundEntity?.payment_id
    ) {
      // Locate order via primary paymentId OR any prior PaymentTransaction with this paymentId
      let order = await prisma.order.findFirst({
        where: { razorpayPaymentId: refundEntity.payment_id },
        select: { id: true, razorpayOrderId: true, totalInr: true },
      });

      if (!order) {
        const priorTx = await prisma.paymentTransaction.findFirst({
          where: { razorpayPaymentId: refundEntity.payment_id },
          select: { orderId: true, razorpayOrderId: true },
        });
        if (priorTx?.orderId) {
          order = await prisma.order.findUnique({
            where: { id: priorTx.orderId },
            select: { id: true, razorpayOrderId: true, totalInr: true },
          });
        }
      }

      const txStatus =
        eventName === "refund.processed"
          ? "REFUNDED"
          : eventName === "refund.failed"
          ? "REFUND_FAILED"
          : "REFUND_INITIATED";

      await recordPaymentTransaction({
        orderId: order?.id ?? null,
        razorpayOrderId: order?.razorpayOrderId || "unknown",
        razorpayPaymentId: refundEntity.payment_id,
        razorpayRefundId: refundEntity.id ?? null,
        eventType: eventName.toUpperCase().replace(".", "_"),
        status: txStatus,
        source: "WEBHOOK",
        amountPaise: refundEntity.amount || 0,
        currency: refundEntity.currency || "INR",
        errorDescription:
          eventName === "refund.failed" ? "Refund failed at Razorpay/bank." : null,
        rawPayload: event as unknown as Prisma.InputJsonValue,
      });

      if (order && eventName === "refund.processed") {
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: "REFUNDED" },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

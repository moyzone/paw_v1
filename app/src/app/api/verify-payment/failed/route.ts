import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { paymentFailedSchema } from "@/lib/validators";
import { recordPaymentTransaction } from "@/lib/orders";
import { fetchRazorpayPaymentMeta } from "@/lib/razorpay";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = paymentFailedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const data = parsed.data;
    const order = await prisma.order.findUnique({
      where: { razorpayOrderId: data.razorpay_order_id },
      select: { id: true, totalInr: true, paymentStatus: true },
    });

    const fetchedMeta = data.razorpay_payment_id
      ? await fetchRazorpayPaymentMeta(data.razorpay_payment_id)
      : null;

    const failureSummary = [
      data.description || data.reason || "Payment failed or declined.",
      data.code ? `[${data.code}]` : null,
      data.step ? `(step: ${data.step})` : null,
    ]
      .filter(Boolean)
      .join(" ");

    // Always append an immutable failure audit record (never overwrites prior attempts)
    await recordPaymentTransaction({
      orderId: order?.id ?? null,
      razorpayOrderId: data.razorpay_order_id,
      razorpayPaymentId: data.razorpay_payment_id ?? null,
      eventType: "PAYMENT_FAILED",
      status: "FAILED",
      source: "CHECKOUT_CLIENT",
      amountPaise: fetchedMeta?.amountPaise || (order ? order.totalInr * 100 : 0),
      currency: fetchedMeta?.currency || "INR",
      method: fetchedMeta?.method ?? null,
      bankOrVpa: fetchedMeta?.bankOrVpa ?? null,
      errorCode: data.code ?? null,
      errorSource: data.source ?? null,
      errorStep: data.step ?? null,
      errorReason: data.reason ?? null,
      errorDescription: data.description || data.reason || "Payment failed or declined.",
      rawPayload: (fetchedMeta?.raw ?? data.rawError ?? undefined) as
        | Prisma.InputJsonValue
        | undefined,
    });

    // Only update Order status if it is still PENDING (never downgrade an already-PAID order)
    if (order && order.paymentStatus === "PENDING") {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "FAILED",
          paymentFailureReason: failureSummary,
        },
      });
    }

    return NextResponse.json({ recorded: true });
  } catch (error) {
    console.error("Record payment failure error:", error);
    return NextResponse.json({ error: "Failed to record failure" }, { status: 500 });
  }
}

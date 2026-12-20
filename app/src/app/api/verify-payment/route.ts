import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSchema } from "@/lib/validators";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { finalizePaidOrder, recordPaymentTransaction } from "@/lib/orders";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Missing required payment verification fields.",
        },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

    // Verify HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      const order = await prisma.order.findUnique({
        where: { razorpayOrderId: razorpay_order_id },
        select: { id: true, totalInr: true },
      });

      await recordPaymentTransaction({
        orderId: order?.id ?? null,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        eventType: "SIGNATURE_MISMATCH",
        status: "SIGNATURE_MISMATCH",
        source: "VERIFY_API",
        amountPaise: order ? order.totalInr * 100 : 0,
        errorCode: "SIGNATURE_MISMATCH",
        errorDescription:
          "HMAC-SHA256 signature verification failed; order was NOT marked as paid.",
      }).catch(() => {});

      return NextResponse.json(
        {
          success: false,
          error: "Payment signature verification failed. Order was not marked as paid.",
        },
        { status: 400 }
      );
    }

    const order = await finalizePaidOrder({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      source: "VERIFY_API",
      eventType: "PAYMENT_VERIFIED",
      request,
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Matching order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      order,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to verify payment." },
      { status: 500 }
    );
  }
}

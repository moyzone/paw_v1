import crypto from "crypto";
import Razorpay from "razorpay";

export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  return { keyId, keySecret };
}

export function isRazorpayConfigured(): boolean {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(keyId && keySecret);
}

export function createRazorpayClient(): Razorpay {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Verifies Razorpay Standard Checkout signature:
 * HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  const { keySecret } = getRazorpayCredentials();
  if (!keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const generated = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(generated, "utf8");
  const receivedBuf = Buffer.from(razorpaySignature.trim(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Verifies Razorpay Webhook X-Razorpay-Signature header using RAZORPAY_WEBHOOK_SECRET.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  receivedSignature: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || !receivedSignature) {
    return false;
  }

  const generated = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(generated, "utf8");
  const receivedBuf = Buffer.from(receivedSignature.trim(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export interface RazorpayPaymentMeta {
  id: string;
  amountPaise: number;
  currency: string;
  method: string | null;
  bankOrVpa: string | null;
  status: string | null;
  raw: Record<string, unknown>;
}

/**
 * Fetches authoritative payment metadata (UPI VPA, card network/last4, bank, method, amount)
 * from Razorpay Payments API for permanent audit logging. Fails gracefully if unreachable.
 */
export async function fetchRazorpayPaymentMeta(
  paymentId: string
): Promise<RazorpayPaymentMeta | null> {
  if (!isRazorpayConfigured() || !paymentId) return null;
  try {
    const rzp = createRazorpayClient();
    const payment = (await rzp.payments.fetch(paymentId)) as unknown as Record<string, unknown>;
    const method = typeof payment.method === "string" ? payment.method : null;
    const vpa = typeof payment.vpa === "string" ? payment.vpa : null;
    const bank = typeof payment.bank === "string" ? payment.bank : null;
    const wallet = typeof payment.wallet === "string" ? payment.wallet : null;
    const card = payment.card as { network?: string; last4?: string } | undefined;
    const cardLabel =
      card?.network || card?.last4
        ? `${card.network || "Card"}${card.last4 ? ` •••• ${card.last4}` : ""}`
        : null;

    return {
      id: paymentId,
      amountPaise: Number(payment.amount) || 0,
      currency: typeof payment.currency === "string" ? payment.currency : "INR",
      method,
      bankOrVpa: vpa || cardLabel || bank || wallet || null,
      status: typeof payment.status === "string" ? payment.status : null,
      raw: payment,
    };
  } catch (err) {
    console.warn("Could not fetch Razorpay payment metadata:", err);
    return null;
  }
}

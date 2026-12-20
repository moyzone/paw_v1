interface SendPasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: "resend" | "console";
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Pawthentic <onboarding@resend.dev>";

  if (!apiKey) {
    console.log("\n========================================================");
    console.log("[Pawthentic Dev Email] Password Reset Requested");
    console.log(`To:   ${to}`);
    console.log(`Link: ${resetUrl}`);
    console.log("========================================================\n");
    return { delivered: false, provider: "console" };
  }

  const safeName = name.replace(/[<>]/g, "");

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #111; line-height: 1.6;">
      <div style="border-bottom: 1px solid #e5e5e5; padding-bottom: 16px; margin-bottom: 24px;">
        <h2 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">PAWTHENTIC</h2>
      </div>
      <p>Hi ${safeName},</p>
      <p>We received a request to reset the password for your Pawthentic account. Click the button below to choose a new password:</p>
      <p style="margin: 28px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #000; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 13px; color: #555;">This link will expire in <strong>1 hour</strong> and can only be used once.</p>
      <p style="font-size: 13px; color: #555;">If you didn't request this, you can safely ignore this email — your password will remain unchanged.</p>
      <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
      <p style="font-size: 12px; color: #888;">If the button doesn't work, copy and paste this URL into your browser:<br />${resetUrl}</p>
    </div>
  `;

  const text = `Hi ${safeName},\n\nWe received a request to reset your Pawthentic password.\nOpen this link to choose a new password (expires in 1 hour):\n${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Reset your Pawthentic password",
      html,
      text,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    console.error("Resend email API failed:", res.status, errBody);
    throw new Error("Failed to send password reset email");
  }

  return { delivered: true, provider: "resend" };
}

interface OrderEmailItem {
  name: string;
  volume: string;
  quantity: number;
  lineTotalInr: number;
}

interface SendOrderConfirmationEmailParams {
  to: string;
  customerName: string;
  orderNumber: string;
  totalInr: number;
  subtotalInr: number;
  shippingInr: number;
  paymentId: string;
  shippingAddress: string;
  items: OrderEmailItem[];
  orderUrl: string;
}

export async function sendOrderConfirmationEmail(
  params: SendOrderConfirmationEmailParams
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Pawthentic <onboarding@resend.dev>";

  if (!apiKey) {
    console.log("\n========================================================");
    console.log("[Pawthentic Dev Email] Order Confirmation");
    console.log(`To:      ${params.to}`);
    console.log(`Order:   ${params.orderNumber} (₹${params.totalInr})`);
    console.log(`Payment: ${params.paymentId}`);
    console.log(`Link:    ${params.orderUrl}`);
    console.log("========================================================\n");
    return { delivered: false, provider: "console" };
  }

  const safeName = params.customerName.replace(/[<>]/g, "");
  const rowsHtml = params.items
    .map(
      (item) => `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${item.name} (${item.volume}) × ${item.quantity}</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;">₹${item.lineTotalInr.toLocaleString("en-IN")}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 580px; margin: 0 auto; color: #111; line-height: 1.6;">
      <div style="border-bottom: 1px solid #e5e5e5; padding-bottom: 16px; margin-bottom: 24px;">
        <h2 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">PAWTHENTIC</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #555;">Order Confirmed · ${params.orderNumber}</p>
      </div>
      <p>Hi ${safeName},</p>
      <p>Thank you for your order! We have received your prepaid payment and are preparing your Pawthentic products for dispatch.</p>

      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
        ${rowsHtml}
        <tr>
          <td style="padding: 8px 0; color: #555;">Subtotal</td>
          <td style="padding: 8px 0; text-align: right;">₹${params.subtotalInr.toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #555;">Shipping</td>
          <td style="padding: 8px 0; text-align: right;">${params.shippingInr === 0 ? "FREE" : `₹${params.shippingInr}`}</td>
        </tr>
        <tr>
          <td style="padding: 12px 0 0; font-size: 16px; font-weight: 700;">Total Paid</td>
          <td style="padding: 12px 0 0; font-size: 16px; font-weight: 700; text-align: right;">₹${params.totalInr.toLocaleString("en-IN")}</td>
        </tr>
      </table>

      <div style="background: #f7f7f7; padding: 14px; border-radius: 8px; font-size: 13px; margin: 20px 0;">
        <strong>Shipping Address:</strong><br />
        ${params.shippingAddress.replace(/[<>]/g, "")}<br /><br />
        <strong>Razorpay Payment ID:</strong> ${params.paymentId}
      </div>

      <p style="margin: 24px 0;">
        <a href="${params.orderUrl}" style="display: inline-block; background: #000; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: 600;">
          View Order Details
        </a>
      </p>
      <p style="font-size: 12px; color: #777;">Need help? Reply to info@getpawthentic.com or call +91-9181030800.</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Order Confirmed: ${params.orderNumber} — Pawthentic`,
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error("Resend order email failed:", res.status, errBody);
      return { delivered: false, provider: "resend" };
    }
    return { delivered: true, provider: "resend" };
  } catch (err) {
    console.error("Resend order email exception:", err);
    return { delivered: false, provider: "resend" };
  }
}

interface SendOrderShippedEmailParams {
  to: string;
  customerName: string;
  orderNumber: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string | null;
  orderUrl: string;
}

export async function sendOrderShippedEmail(
  params: SendOrderShippedEmailParams
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Pawthentic <onboarding@resend.dev>";

  if (!apiKey) {
    console.log("\n========================================================");
    console.log("[Pawthentic Dev Email] Order Shipped");
    console.log(`To:       ${params.to}`);
    console.log(`Order:    ${params.orderNumber}`);
    console.log(`Courier:  ${params.courierName} / ${params.trackingNumber}`);
    console.log("========================================================\n");
    return { delivered: false, provider: "console" };
  }

  const safeName = params.customerName.replace(/[<>]/g, "");
  const trackBtn = params.trackingUrl
    ? `<p style="margin: 24px 0;"><a href="${params.trackingUrl}" style="display: inline-block; background: #000; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: 600;">Track Shipment</a></p>`
    : "";

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 580px; margin: 0 auto; color: #111; line-height: 1.6;">
      <div style="border-bottom: 1px solid #e5e5e5; padding-bottom: 16px; margin-bottom: 24px;">
        <h2 style="margin: 0; font-size: 22px;">PAWTHENTIC</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #555;">Your Order Has Shipped · ${params.orderNumber}</p>
      </div>
      <p>Hi ${safeName},</p>
      <p>Great news! Your Pawthentic order <strong>${params.orderNumber}</strong> is on its way.</p>
      <div style="background: #f7f7f7; padding: 14px; border-radius: 8px; font-size: 14px; margin: 20px 0;">
        <strong>Courier:</strong> ${params.courierName}<br />
        <strong>Tracking Number:</strong> ${params.trackingNumber}
      </div>
      ${trackBtn}
      <p style="font-size: 13px; color: #555;">View full order details anytime: <a href="${params.orderUrl}">${params.orderUrl}</a></p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Your Pawthentic Order ${params.orderNumber} Has Shipped!`,
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error("Resend shipped email failed:", res.status, errBody);
      return { delivered: false, provider: "resend" };
    }
    return { delivered: true, provider: "resend" };
  } catch (err) {
    console.error("Resend shipped email exception:", err);
    return { delivered: false, provider: "resend" };
  }
}

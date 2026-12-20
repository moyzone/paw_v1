import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  FREE_SHIPPING_THRESHOLD_INR,
  MAX_QTY_PER_ITEM,
  STANDARD_SHIPPING_FEE_INR,
} from "@/lib/cart";
import { generateOrderNumber } from "@/lib/orders";
import {
  createRazorpayClient,
  getRazorpayCredentials,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { createOrderSchema } from "@/lib/validators";

interface RazorpaySdkError {
  statusCode?: number;
  error?: {
    code?: string;
    description?: string;
  };
  message?: string;
}

export async function POST(request: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Razorpay is not configured on the server. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Please check your shipping details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const data = parsed.data;

    // Resolve cart lines: prefer DB cart for logged-in user if items omitted, otherwise validate provided items
    let requestedLines: Array<{ productId: string; quantity: number }> = [];
    if (user && (!data.items || data.items.length === 0)) {
      const dbCart = await prisma.cartItem.findMany({
        where: { userId: user.id },
        select: { productId: true, quantity: true },
      });
      requestedLines = dbCart;
    } else if (data.items && data.items.length > 0) {
      requestedLines = data.items;
    }

    if (requestedLines.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty. Add at least one product before checking out." },
        { status: 400 }
      );
    }

    // Fetch live authoritative prices & stock from MySQL (never trust client-sent amounts)
    const productIds = [...new Set(requestedLines.map((line) => line.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const orderItemsData: Array<{
      productId: string;
      sku: string;
      name: string;
      volume: string;
      image: string;
      unitPriceInr: number;
      unitMrpInr: number;
      quantity: number;
      lineTotalInr: number;
    }> = [];

    let subtotalInr = 0;
    let mrpTotalInr = 0;

    for (const line of requestedLines) {
      const product = productMap.get(line.productId);
      if (!product || !product.isActive) {
        return NextResponse.json(
          { error: "One or more items in your cart are no longer available." },
          { status: 400 }
        );
      }

      const qty = Math.min(line.quantity, MAX_QTY_PER_ITEM);
      if (product.stock < qty) {
        return NextResponse.json(
          {
            error:
              product.stock === 0
                ? `${product.name} is currently out of stock.`
                : `Only ${product.stock} unit(s) of ${product.name} left in stock.`,
          },
          { status: 400 }
        );
      }

      const lineTotalInr = product.priceInr * qty;
      const lineMrpInr = product.mrpInr * qty;
      subtotalInr += lineTotalInr;
      mrpTotalInr += lineMrpInr;

      orderItemsData.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        volume: product.volume,
        image: product.image,
        unitPriceInr: product.priceInr,
        unitMrpInr: product.mrpInr,
        quantity: qty,
        lineTotalInr,
      });
    }

    const savingsInr = Math.max(0, mrpTotalInr - subtotalInr);
    const shippingInr =
      subtotalInr >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_FEE_INR;
    const totalInr = subtotalInr + shippingInr;
    const amountPaise = Math.round(totalInr * 100);

    // Razorpay requires minimum 100 paise (₹1)
    if (amountPaise < 100) {
      return NextResponse.json(
        { error: "Order amount must be at least ₹1 (100 paise)." },
        { status: 400 }
      );
    }

    const orderNumber = generateOrderNumber();

    // Call Razorpay Orders API
    let rzpOrder: { id: string; amount: number | string; currency: string };
    try {
      const razorpay = createRazorpayClient();
      rzpOrder = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: orderNumber,
        notes: {
          orderNumber,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
        },
      });
    } catch (err) {
      const rzpErr = err as RazorpaySdkError;
      console.error("Razorpay create order error:", rzpErr);
      if (rzpErr?.statusCode === 401) {
        return NextResponse.json(
          { error: "Razorpay authentication failed. Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET." },
          { status: 401 }
        );
      }
      return NextResponse.json(
        {
          error:
            rzpErr?.error?.description ||
            "Could not initialize payment with Razorpay. Please try again.",
        },
        { status: 500 }
      );
    }

    // Persist pending order & optionally save shipping address for logged-in user
    await prisma.$transaction(async (tx) => {
      await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
          shippingFullName: data.shipping.fullName,
          shippingPhone: data.shipping.phone,
          shippingLine1: data.shipping.line1,
          shippingLine2: data.shipping.line2,
          shippingCity: data.shipping.city,
          shippingState: data.shipping.state,
          shippingPincode: data.shipping.pincode,
          shippingCountry: data.shipping.country,
          subtotalInr,
          mrpTotalInr,
          savingsInr,
          shippingInr,
          totalInr,
          paymentStatus: "PENDING",
          orderStatus: "PENDING_PAYMENT",
          razorpayOrderId: rzpOrder.id,
          items: {
            create: orderItemsData,
          },
        },
      });

      if (user && data.saveAddress) {
        const existingCount = await tx.address.count({ where: { userId: user.id } });
        await tx.address.create({
          data: {
            userId: user.id,
            label: "Shipping",
            fullName: data.shipping.fullName,
            phone: data.shipping.phone,
            line1: data.shipping.line1,
            line2: data.shipping.line2,
            city: data.shipping.city,
            state: data.shipping.state,
            pincode: data.shipping.pincode,
            country: data.shipping.country,
            isDefault: existingCount === 0,
          },
        });
      }
    });

    const { keyId } = getRazorpayCredentials();

    return NextResponse.json({
      order_id: rzpOrder.id,
      amount: Number(rzpOrder.amount),
      currency: rzpOrder.currency,
      orderNumber,
      keyId,
    });
  } catch (error) {
    console.error("Create order endpoint error:", error);
    return NextResponse.json(
      { error: "Unable to create order right now. Please try again." },
      { status: 500 }
    );
  }
}

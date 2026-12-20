"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useCart } from "../Components/CartProvider";
import { useAuth } from "../Components/AuthProvider";

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, callback: (response: RazorpayFailedResponse) => void) => void;
}

interface CheckoutWindow {
  Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  fbq?: (event: string, action: string, params?: Record<string, unknown>) => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { cart, loading: cartLoading, clearCart, refreshCart } = useCart();

  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("new");

  // Contact & shipping form
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingFullName, setShippingFullName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [acceptedPolicies, setAcceptedPolicies] = useState(true);

  const [processing, setProcessing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  // Detect if script was already loaded from prior navigation
  useEffect(() => {
    if (typeof window !== "undefined" && (window as unknown as CheckoutWindow).Razorpay) {
      setScriptLoaded(true);
    }
  }, []);

  // Pre-fill logged-in user details and load saved addresses
  useEffect(() => {
    if (authLoading || !user) return;
    setCustomerName((prev) => prev || user.name);
    setCustomerEmail((prev) => prev || user.email);
    setCustomerPhone((prev) => prev || user.phone || "");
    setShippingFullName((prev) => prev || user.name);
    setShippingPhone((prev) => prev || user.phone || "");

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/account/addresses", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const list = (data.addresses || []) as SavedAddress[];
        setSavedAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(defaultAddr.id);
          setShippingFullName(defaultAddr.fullName);
          setShippingPhone(defaultAddr.phone);
          setLine1(defaultAddr.line1);
          setLine2(defaultAddr.line2 || "");
          setCity(defaultAddr.city);
          setStateName(defaultAddr.state);
          setPincode(defaultAddr.pincode);
          setSaveAddress(false);
        }
      } catch {
        // Ignore address prefetch errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const handleSelectSavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId === "new") {
      setShippingFullName(customerName);
      setShippingPhone(customerPhone);
      setLine1("");
      setLine2("");
      setCity("");
      setStateName("");
      setPincode("");
      setSaveAddress(true);
      return;
    }

    const found = savedAddresses.find((a) => a.id === addrId);
    if (found) {
      setShippingFullName(found.fullName);
      setShippingPhone(found.phone);
      setLine1(found.line1);
      setLine2(found.line2 || "");
      setCity(found.city);
      setStateName(found.state);
      setPincode(found.pincode);
      setSaveAddress(false);
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);

    if (cart.items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (!acceptedPolicies) {
      setError("Please confirm you agree to our Terms, Shipping, and Refund Policies.");
      return;
    }

    const win = window as unknown as CheckoutWindow;
    if (!scriptLoaded || !win.Razorpay) {
      setError("Razorpay checkout script is still loading. Please wait a moment and try again.");
      return;
    }

    setProcessing(true);

    try {
      // Track Meta Pixel InitiateCheckout
      if (win.fbq) {
        win.fbq("track", "InitiateCheckout", {
          num_items: cart.itemCount,
          value: cart.totalInr,
          currency: "INR",
        });
      }

      // Step 1: Create Razorpay Order on backend (prices calculated strictly from MySQL)
      const createRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shipping: {
            fullName: shippingFullName || customerName,
            phone: shippingPhone || customerPhone,
            line1,
            line2: line2 || undefined,
            city,
            state: stateName,
            pincode,
            country: "India",
          },
          saveAddress: Boolean(user && selectedAddressId === "new" && saveAddress),
          items: cart.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const orderData = await createRes.json();
      if (!createRes.ok) {
        setError(orderData.error || "Could not create your order. Please try again.");
        setProcessing(false);
        return;
      }

      const razorpayKey =
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || (orderData.keyId as string);
      if (!razorpayKey) {
        setError("Razorpay Key ID is missing. Please check NEXT_PUBLIC_RAZORPAY_KEY_ID.");
        setProcessing(false);
        return;
      }

      // Step 2: Open Razorpay Standard Checkout modal
      const rzp = new win.Razorpay({
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Pawthentic",
        description: `Order ${orderData.orderNumber} (${cart.itemCount} ${
          cart.itemCount === 1 ? "item" : "items"
        })`,
        image: "/images/logo_p.png",
        order_id: orderData.order_id,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone.replace(/[^\d+]/g, ""),
        },
        notes: {
          orderNumber: orderData.orderNumber,
        },
        theme: {
          color: "#000000",
        },
        handler: async (response: RazorpaySuccessResponse) => {
          // Step 3: Verify HMAC-SHA256 payment signature on backend
          setVerifying(true);
          setError(null);
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              setError(
                verifyData.error ||
                  "Payment verification failed. Please contact info@getpawthentic.com with your payment ID."
              );
              setVerifying(false);
              setProcessing(false);
              return;
            }

            // Fire Meta Pixel Purchase only after verified backend payment
            if (win.fbq) {
              win.fbq("track", "Purchase", {
                value: verifyData.order?.totalInr ?? cart.totalInr,
                currency: "INR",
                content_type: "product",
                content_ids: cart.items.map((i) => i.sku),
              });
            }

            // Clear guest cart & refresh DB cart
            if (!user) {
              await clearCart();
            } else {
              await refreshCart();
            }

            router.push(
              `/orders/${encodeURIComponent(verifyData.orderNumber)}?paid=1&pid=${encodeURIComponent(
                response.razorpay_payment_id
              )}`
            );
          } catch {
            setError(
              "Network error while verifying payment. Please do not pay again — check your email or contact support."
            );
            setVerifying(false);
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setInfoNotice(
              "Payment window was closed before completing payment. Your cart is still saved — click Pay Now whenever you're ready."
            );
          },
        },
      });

      rzp.on("payment.failed", async (failedResponse: RazorpayFailedResponse) => {
        const err = failedResponse?.error;
        const failedPaymentId = err?.metadata?.payment_id || null;
        const desc =
          err?.description ||
          "Payment was declined or failed. Please try another UPI app, card, or bank.";
        setError(
          failedPaymentId
            ? `Payment failed: ${desc} (Reference ID: ${failedPaymentId} — if money was deducted, Razorpay auto-refunds within 5–7 business days or share this ID with support.)`
            : `Payment failed: ${desc}`
        );
        setProcessing(false);

        await fetch("/api/verify-payment/failed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: err?.metadata?.order_id || orderData.order_id,
            razorpay_payment_id: failedPaymentId,
            code: err?.code || null,
            source: err?.source || null,
            step: err?.step || null,
            reason: err?.reason || null,
            description: desc,
            rawError: err || null,
          }),
        }).catch(() => {});
      });

      rzp.open();
    } catch {
      setError("Network error while starting checkout. Please try again.");
      setProcessing(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-secondary">
        Loading checkout...
      </div>
    );
  }

  if (cart.items.length === 0 && !verifying) {
    return (
      <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-16 px-4">
        <div className="max-w-lg mx-auto bg-white border border-theme rounded-2xl p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <ShoppingBag size={28} className="text-secondary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
          <p className="text-sm text-secondary mb-6">
            Add Pawthentic shampoos to your cart before proceeding to checkout.
          </p>
          <Link
            href="/Products"
            className="inline-block px-7 py-3 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90 transition"
          >
            Shop Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-10 px-4">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />

      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent mb-2"
          >
            <ArrowLeft size={15} /> Back to Cart
          </Link>
          <h1 className="text-3xl font-bold">Secure Checkout</h1>
          <p className="text-sm text-secondary mt-1">
            Prepaid orders only · Instant UPI, Cards, NetBanking &amp; Wallets via Razorpay.
          </p>
        </div>

        {verifying && (
          <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>Payment received! Verifying signature and confirming your order...</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoNotice && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
            {infoNotice}
          </div>
        )}

        <form onSubmit={handlePayNow} className="grid lg:grid-cols-3 gap-8 items-start">
          {/* Left: Contact & Shipping Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Info */}
            <div className="bg-white border border-theme rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold">1. Contact Details</h2>
                {!user && (
                  <Link
                    href="/login?next=/checkout"
                    className="text-xs font-semibold text-accent underline underline-offset-2"
                  >
                    Have an account? Sign in
                  </Link>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (!shippingFullName) setShippingFullName(e.target.value);
                    }}
                    placeholder="Priya Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (!shippingPhone) setShippingPhone(e.target.value);
                    }}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">
                    Email Address * <span className="font-normal text-secondary">(for order receipt &amp; tracking)</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-white border border-theme rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <MapPin size={18} />
                <h2 className="text-lg font-bold">2. Shipping Address (India)</h2>
              </div>

              {savedAddresses.length > 0 && (
                <div className="mb-5 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Choose a Saved Address
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr.id)}
                        className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                          selectedAddressId === addr.id
                            ? "border-black bg-gray-50 ring-1 ring-black"
                            : "border-theme hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span>{addr.label}</span>
                          {addr.isDefault && <span className="text-green-700">Default</span>}
                        </div>
                        <p className="text-sm font-semibold">{addr.fullName}</p>
                        <p className="text-xs text-secondary line-clamp-2">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} -{" "}
                          {addr.pincode}
                        </p>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleSelectSavedAddress("new")}
                      className={`text-left p-3.5 rounded-xl border border-dashed transition cursor-pointer flex items-center justify-center text-sm font-semibold ${
                        selectedAddressId === "new"
                          ? "border-black bg-gray-50"
                          : "border-theme text-secondary hover:text-black"
                      }`}
                    >
                      + Use a Different Address
                    </button>
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingFullName}
                    onChange={(e) => setShippingFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Delivery Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">
                    Address Line 1 (House / Flat / Street) *
                  </label>
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Flat 402, Green Park Residency, MG Road"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">
                    Address Line 2 / Landmark <span className="font-normal text-secondary">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Near City Mall"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">State *</label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Karnataka"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    6-Digit PIN Code *
                  </label>
                  <input
                    type="text"
                    required
                    pattern="\d{6}"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="560001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Country</label>
                  <input
                    type="text"
                    value="India"
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl border border-theme bg-gray-50 text-secondary text-sm"
                  />
                </div>
              </div>

              {user && selectedAddressId === "new" && (
                <label className="mt-4 flex items-center gap-2 text-xs text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                  />
                  Save this address to my account for future orders
                </label>
              )}
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-theme rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard size={18} />
                <h2 className="text-lg font-bold">3. Payment Method</h2>
              </div>

              <div className="p-4 rounded-xl border-2 border-black bg-gray-50 flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-sm">
                    Pay Online with Razorpay (UPI, Cards, NetBanking, Wallets)
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    Instant confirmation via Google Pay, PhonePe, Paytm, Credit/Debit Cards, and
                    NetBanking. Cash on Delivery is not available.
                  </p>
                </div>
                <Lock size={18} className="shrink-0 text-accent mt-0.5" />
              </div>

              <label className="mt-4 flex items-start gap-2.5 text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPolicies}
                  onChange={(e) => setAcceptedPolicies(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms-and-conditions" target="_blank" className="underline text-accent">
                    Terms &amp; Conditions
                  </Link>
                  ,{" "}
                  <Link href="/shipping-policy" target="_blank" className="underline text-accent">
                    Shipping Policy
                  </Link>
                  , and{" "}
                  <Link href="/refund-policy" target="_blank" className="underline text-accent">
                    Cancellation &amp; No-Return Refund Policy
                  </Link>
                  .
                </span>
              </label>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="bg-white border border-theme rounded-2xl p-6 sticky top-24 space-y-5">
            <h2 className="text-xl font-bold">Order Summary</h2>

            <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.productId} className="py-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg border border-theme bg-white flex items-center justify-center p-1 shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-secondary">
                      {item.volume} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-bold whitespace-nowrap">
                    {formatInr(item.lineTotalInr)}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm pt-3 border-t border-theme">
              <div className="flex justify-between">
                <span className="text-secondary">Subtotal</span>
                <span>{formatInr(cart.subtotalInr)}</span>
              </div>
              {cart.savingsInr > 0 && (
                <div className="flex justify-between text-green-700 text-xs font-medium">
                  <span>Savings</span>
                  <span>-{formatInr(cart.savingsInr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-secondary">Shipping</span>
                <span className={cart.shippingInr === 0 ? "text-green-700 font-semibold" : ""}>
                  {cart.shippingInr === 0 ? "FREE" : formatInr(cart.shippingInr)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-theme">
                <span>Total Payable</span>
                <span>{formatInr(cart.totalInr)}</span>
              </div>
              <p className="text-xs text-secondary">Inclusive of all taxes</p>
            </div>

            <button
              type="submit"
              disabled={processing || verifying || !scriptLoaded}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-accent text-white font-semibold hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
            >
              <Lock size={16} />
              {verifying
                ? "Verifying Payment..."
                : processing
                ? "Opening Razorpay..."
                : !scriptLoaded
                ? "Loading Payment..."
                : `Pay ${formatInr(cart.totalInr)} Now`}
            </button>

            <div className="flex items-center gap-2 text-xs text-secondary pt-2 border-t border-theme">
              <ShieldCheck size={16} className="text-accent shrink-0" />
              <span>256-bit SSL encrypted checkout powered by Razorpay.</span>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

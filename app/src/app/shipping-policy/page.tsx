import type { Metadata } from "next";
import PolicyLayout from "../Components/PolicyLayout";
import { BUSINESS_INFO } from "@/lib/businessInfo";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description:
    "Shipping charges, dispatch times, and pan-India delivery timelines for Pawthentic orders.",
};

export default function ShippingPolicyPage() {
  return (
    <PolicyLayout
      title="Shipping & Delivery Policy"
      subtitle="Everything you need to know about dispatch times, shipping charges, and pan-India delivery."
      currentPath="/shipping-policy"
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold">1. Serviceable Locations</h2>
        <p className="text-secondary">
          We currently ship across <strong>India</strong> through trusted domestic courier partners
          covering all major metros, cities, and serviceable PIN codes. We do not offer
          international shipping at this time.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">2. Order Processing &amp; Dispatch</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            All confirmed prepaid orders are processed and dispatched within{" "}
            <strong>1–2 business days</strong> (excluding Sundays and public holidays).
          </li>
          <li>
            Once your order is shipped, you will receive a shipping confirmation email with your
            courier name and tracking ID.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">3. Estimated Delivery Timelines</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            <strong>Metro &amp; Tier-1 Cities:</strong> 2–5 business days after dispatch.
          </li>
          <li>
            <strong>Rest of India / Remote PIN Codes:</strong> 4–7 business days after dispatch.
          </li>
        </ul>
        <p className="text-secondary text-sm">
          While we work with reliable courier partners to deliver on time, occasional delays due to
          weather, regional restrictions, or courier operational issues may occur.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">4. Shipping Charges &amp; Payment Mode</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            <strong>Free Shipping</strong> on prepaid orders of{" "}
            <strong>₹{BUSINESS_INFO.freeShippingThresholdInr} or more</strong>.
          </li>
          <li>
            A flat shipping charge of <strong>₹{BUSINESS_INFO.shippingFeeInr}</strong> applies to
            orders below ₹{BUSINESS_INFO.freeShippingThresholdInr}.
          </li>
          <li>
            All orders are <strong>prepaid only</strong> (UPI, Cards, NetBanking, Wallets). Cash on
            Delivery (COD) is currently not available.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">5. Failed Delivery or Incorrect Address</h2>
        <p className="text-secondary">
          Please double-check your shipping address, 6-digit PIN code, and active phone number
          before completing payment. If a shipment is returned to us because the address was
          incomplete/incorrect or the recipient was repeatedly unreachable, re-shipping charges may
          apply.
        </p>
      </section>

      <section className="space-y-2 bg-gray-50 border border-theme rounded-xl p-5">
        <h2 className="text-base font-bold">Need Help with Your Shipment?</h2>
        <p className="text-secondary text-sm">
          Email us with your Order ID at{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-accent underline">
            {BUSINESS_INFO.email}
          </a>{" "}
          or call/WhatsApp {BUSINESS_INFO.phone} ({BUSINESS_INFO.supportHours}).
        </p>
      </section>
    </PolicyLayout>
  );
}

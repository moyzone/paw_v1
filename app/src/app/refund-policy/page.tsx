import type { Metadata } from "next";
import PolicyLayout from "../Components/PolicyLayout";
import { BUSINESS_INFO } from "@/lib/businessInfo";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
  description:
    "Pawthentic's no-return policy on pet grooming products, order cancellation terms, and damaged-item refund/replacement process.",
};

export default function RefundPolicyPage() {
  return (
    <PolicyLayout
      title="Cancellation & Refund Policy"
      subtitle="Clear terms on order cancellations, non-returnable hygiene products, and damaged-item resolutions."
      currentPath="/refund-policy"
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold">1. No Return Policy (Hygiene &amp; Pet Safety)</h2>
        <p className="text-secondary">
          Because Pawthentic shampoos are personal pet care and hygiene products,{" "}
          <strong>all sales are final and we do not accept returns or exchanges</strong> once an
          order has been delivered (including change-of-mind purchases or opened/used bottles). This
          strict policy ensures every pet parent receives 100% fresh, sealed, and untampered
          products.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">2. Exceptions: Damaged, Leaked, or Wrong Item</h2>
        <p className="text-secondary">
          Your satisfaction matters to us. We provide a free replacement or full refund{" "}
          <strong>only</strong> in the rare event that:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>You received a physically damaged or heavily leaked bottle in transit;</li>
          <li>You received an expired product; or</li>
          <li>You received a different product than what you ordered.</li>
        </ul>
        <p className="text-secondary">
          To claim a resolution under these exceptions, please contact us within{" "}
          <strong>48 hours of delivery</strong> at{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-accent underline">
            {BUSINESS_INFO.email}
          </a>{" "}
          or WhatsApp <strong>{BUSINESS_INFO.phone}</strong> with your <strong>Order ID</strong> and
          clear photos or an unboxing video showing the shipping label and the issue.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">3. Order Cancellation</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            <strong>Before Dispatch:</strong> You may request an order cancellation by contacting us
            via email or phone <strong>before the order is dispatched</strong> from our warehouse.
          </li>
          <li>
            <strong>After Dispatch:</strong> Once an order has been handed over to our courier
            partner, it cannot be cancelled.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">4. Refund Processing Timeline</h2>
        <p className="text-secondary">
          For approved pre-dispatch cancellations or verified damaged/wrong-item claims where a
          refund is issued instead of a replacement:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            Refunds are initiated within <strong>2 business days</strong> of approval.
          </li>
          <li>
            The refunded amount is credited back to your{" "}
            <strong>original payment method</strong> (UPI, Card, NetBanking, or Wallet) within{" "}
            <strong>5–7 business days</strong>, depending on your bank or payment provider.
          </li>
        </ul>
      </section>

      <section className="space-y-2 bg-gray-50 border border-theme rounded-xl p-5">
        <h2 className="text-base font-bold">Support for Cancellations &amp; Claims</h2>
        <p className="text-secondary text-sm">
          Email:{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-accent underline">
            {BUSINESS_INFO.email}
          </a>
          <br />
          Phone / WhatsApp: {BUSINESS_INFO.phone} ({BUSINESS_INFO.supportHours})
        </p>
      </section>
    </PolicyLayout>
  );
}

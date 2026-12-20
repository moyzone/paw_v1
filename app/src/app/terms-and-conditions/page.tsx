import type { Metadata } from "next";
import Link from "next/link";
import PolicyLayout from "../Components/PolicyLayout";
import { BUSINESS_INFO } from "@/lib/businessInfo";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and Conditions governing purchases and use of the Pawthentic website (getpawthentic.com).",
};

export default function TermsAndConditionsPage() {
  return (
    <PolicyLayout
      title="Terms & Conditions"
      subtitle={`Please read these terms carefully before using ${BUSINESS_INFO.websiteUrl} or placing an order.`}
      currentPath="/terms-and-conditions"
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold">1. Acceptance of Terms</h2>
        <p className="text-secondary">
          By accessing or purchasing from <strong>{BUSINESS_INFO.websiteUrl}</strong>, operated by{" "}
          <strong>{BUSINESS_INFO.legalEntityName}</strong> (&ldquo;{BUSINESS_INFO.brandName}
          &rdquo;), you agree to be bound by these Terms &amp; Conditions and our{" "}
          <Link href="/privacy-policy" className="underline text-accent">
            Privacy Policy
          </Link>
          ,{" "}
          <Link href="/shipping-policy" className="underline text-accent">
            Shipping Policy
          </Link>
          , and{" "}
          <Link href="/refund-policy" className="underline text-accent">
            Cancellation &amp; Refund Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">2. Products &amp; Usage</h2>
        <p className="text-secondary">
          All Pawthentic pet shampoos are formulated strictly for external pet grooming use on dogs
          or cats as labeled on each bottle. Product images are for illustrative purposes; slight
          variations in packaging or natural ingredient color may occur between batches. If your pet
          has a known skin condition or allergy, please consult a veterinarian before use.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">3. Pricing &amp; Payment Terms (Prepaid Only)</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            All prices listed on our website are in <strong>Indian Rupees (INR / ₹)</strong> and
            are inclusive of applicable taxes unless stated otherwise.
          </li>
          <li>
            We currently accept <strong>prepaid online payments only</strong> (UPI, Credit/Debit
            Cards, NetBanking, and supported Wallets) processed securely via Razorpay.{" "}
            <strong>Cash on Delivery (COD) is not available</strong> at this time.
          </li>
          <li>
            Orders are confirmed only after successful payment authorization. We reserve the right
            to cancel any order in case of pricing errors, stock unavailability, or suspected fraud,
            with a full refund issued to the original payment method.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">4. Accounts &amp; Accurate Information</h2>
        <p className="text-secondary">
          You are responsible for maintaining the confidentiality of your account credentials and
          for providing accurate contact and delivery details (full name, mobile number, street
          address, and 6-digit PIN code). Pawthentic is not responsible for delivery delays or
          failed deliveries resulting from incorrect address or phone details provided at checkout.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">5. Shipping, Cancellations &amp; Refunds</h2>
        <p className="text-secondary">
          Delivery timelines, shipping charges, our no-return policy on pet hygiene products, and
          damaged/wrong-item exceptions are governed by our{" "}
          <Link href="/shipping-policy" className="underline text-accent font-medium">
            Shipping &amp; Delivery Policy
          </Link>{" "}
          and{" "}
          <Link href="/refund-policy" className="underline text-accent font-medium">
            Cancellation &amp; Refund Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">6. Intellectual Property</h2>
        <p className="text-secondary">
          All brand names, logos, product photographs, copy, graphics, and code on this website are
          the intellectual property of {BUSINESS_INFO.legalEntityName} and may not be copied,
          reproduced, or redistributed without prior written consent.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">7. Limitation of Liability &amp; Governing Law</h2>
        <p className="text-secondary">
          To the maximum extent permitted under applicable Indian law, {BUSINESS_INFO.brandName}
          &apos;s aggregate liability for any claim relating to an order shall not exceed the total
          amount paid by you for that order. These Terms are governed by and construed in
          accordance with the laws of <strong>India</strong>.
        </p>
      </section>

      <section className="space-y-2 bg-gray-50 border border-theme rounded-xl p-5">
        <h2 className="text-base font-bold">Contact Us</h2>
        <p className="text-secondary text-sm">
          Questions about these Terms? Reach us at{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-accent underline">
            {BUSINESS_INFO.email}
          </a>{" "}
          or call {BUSINESS_INFO.phone} ({BUSINESS_INFO.supportHours}).
        </p>
      </section>
    </PolicyLayout>
  );
}

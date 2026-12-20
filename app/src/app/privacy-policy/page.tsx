import type { Metadata } from "next";
import PolicyLayout from "../Components/PolicyLayout";
import { BUSINESS_INFO } from "@/lib/businessInfo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Pawthentic collects, uses, and protects your personal information when you shop on getpawthentic.com.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout
      title="Privacy Policy"
      subtitle={`How ${BUSINESS_INFO.brandName} collects, uses, and safeguards your personal information.`}
      currentPath="/privacy-policy"
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold">1. Overview</h2>
        <p className="text-secondary">
          {BUSINESS_INFO.legalEntityName} (&ldquo;{BUSINESS_INFO.brandName}&rdquo;, &ldquo;we&rdquo;,
          &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates{" "}
          <strong>{BUSINESS_INFO.websiteUrl}</strong>. We respect your privacy and are committed to
          protecting the personal information you share with us when browsing our website, creating
          an account, or purchasing our pet care products.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">2. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            <strong>Account &amp; Contact Information:</strong> Your name, email address, phone
            number, and profile details provided during sign-up, Google Sign-In, or checkout.
          </li>
          <li>
            <strong>Shipping &amp; Order Details:</strong> Delivery address, PIN code, city, state,
            products ordered, and order status updates.
          </li>
          <li>
            <strong>Payment Information:</strong> Online payments are processed securely by our
            payment gateway partner (<strong>Razorpay</strong>). We do <strong>not</strong> store
            your credit/debit card numbers, CVV, UPI PINs, or net banking credentials on our
            servers.
          </li>
          <li>
            <strong>Technical &amp; Usage Data:</strong> Browser type, device details, cookies for
            keeping you signed in and maintaining your shopping cart, and analytics/pixel events to
            improve store performance.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">3. How We Use Your Information</h2>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>To process, confirm, pack, and ship your prepaid orders across India.</li>
          <li>To send order confirmations, shipping/tracking alerts, and password reset emails.</li>
          <li>To provide customer support and resolve delivery or damaged-item issues.</li>
          <li>To prevent fraud, unauthorized access, and duplicate transactions.</li>
          <li>To comply with applicable Indian legal, tax, and accounting obligations.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">4. Sharing of Information</h2>
        <p className="text-secondary">
          We never sell or rent your personal information. We only share limited, necessary data
          with trusted service providers who help us operate our store:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-secondary">
          <li>
            <strong>Payment Gateway (Razorpay):</strong> To securely authorize and verify online
            payments.
          </li>
          <li>
            <strong>Logistics &amp; Courier Partners:</strong> Your name, shipping address, and
            phone number so deliveries reach you reliably.
          </li>
          <li>
            <strong>Transactional Email Services:</strong> To deliver order receipts, tracking
            updates, and account security messages.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">5. Cookies &amp; Security</h2>
        <p className="text-secondary">
          We use secure HTTP-only cookies for authentication sessions and local storage for guest
          shopping carts. Passwords are stored using strong one-way cryptographic hashing
          (bcrypt), and all payment flows occur over encrypted HTTPS connections.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">6. Your Rights &amp; Data Requests</h2>
        <p className="text-secondary">
          You may view or update your profile and saved addresses anytime from your account page.
          To request correction or deletion of your personal data, please email us at{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-accent underline">
            {BUSINESS_INFO.email}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2 bg-gray-50 border border-theme rounded-xl p-5">
        <h2 className="text-base font-bold">Grievance &amp; Privacy Contact</h2>
        <p className="text-secondary text-sm">
          <strong>{BUSINESS_INFO.legalEntityName}</strong>
          <br />
          Email: {BUSINESS_INFO.email}
          <br />
          Phone: {BUSINESS_INFO.phone} ({BUSINESS_INFO.supportHours})
          <br />
          Address: {BUSINESS_INFO.operationalAddress}
        </p>
      </section>
    </PolicyLayout>
  );
}

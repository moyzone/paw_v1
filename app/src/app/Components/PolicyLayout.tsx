import Link from "next/link";
import { BUSINESS_INFO } from "@/lib/businessInfo";

interface PolicyLayoutProps {
  title: string;
  subtitle: string;
  currentPath: string;
  children: React.ReactNode;
}

const POLICY_LINKS = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-and-conditions", label: "Terms & Conditions" },
  { href: "/shipping-policy", label: "Shipping & Delivery" },
  { href: "/refund-policy", label: "Cancellation & Refund" },
  { href: "/ContactUs", label: "Contact Us" },
];

export default function PolicyLayout({
  title,
  subtitle,
  currentPath,
  children,
}: PolicyLayoutProps) {
  return (
    <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-secondary mb-6">
          <Link href="/" className="hover:text-accent transition">
            Home
          </Link>
          <span>/</span>
          <span className="text-accent font-semibold">{title}</span>
        </div>

        {/* Header */}
        <div className="bg-white border border-theme rounded-2xl p-8 sm:p-10 shadow-xs">
          <div className="border-b border-theme pb-6 mb-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-accent mb-2">
              {title}
            </h1>
            <p className="text-secondary text-sm sm:text-base">{subtitle}</p>
            <p className="text-xs text-secondary mt-3">
              Last updated: <strong>{BUSINESS_INFO.lastUpdated}</strong>
            </p>
          </div>

          <div className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)]">
            {children}
          </div>

          {/* Policy Cross-Navigation */}
          <div className="mt-10 pt-6 border-t border-theme">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-3">
              Related Policies &amp; Support
            </p>
            <div className="flex flex-wrap gap-2">
              {POLICY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                    currentPath === item.href
                      ? "bg-black text-white border-black"
                      : "bg-gray-50 border-theme text-secondary hover:text-black"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

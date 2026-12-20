"use client";

import Link from "next/link";
import { Instagram, Phone, Mail, MapPin } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/businessInfo";

const Footer = () => {
  return (
    <footer className="relative bg-[var(--background)] text-secondary border-t border-theme">
      <div className="max-w-7xl mx-auto px-6 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 text-left">
        <div>
          <h3 className="text-2xl font-bold text-accent mb-3 flex items-center gap-2">
            <img src="/images/only_logo_no_bg.png" alt="Logo" className="w-auto h-8" />
            {BUSINESS_INFO.brandName}
          </h3>
          <p className="text-sm leading-relaxed">
            Premium natural pet care products with a Pure Paw Promise.
            Trusted by pet parents across India for safe, effective grooming solutions.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-accent mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            {[
              { label: "Home", href: "/" },
              { label: "About Us", href: "/AboutUs" },
              { label: "Products", href: "/Products" },
              { label: "Cart", href: "/cart" },
              { label: "Contact Us", href: "/ContactUs" },
            ].map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className="hover:text-accent transition">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-accent mb-3">Policies</h4>
          <ul className="space-y-2 text-sm">
            {[
              { label: "Privacy Policy", href: "/privacy-policy" },
              { label: "Terms & Conditions", href: "/terms-and-conditions" },
              { label: "Shipping & Delivery Policy", href: "/shipping-policy" },
              { label: "Cancellation & Refund Policy", href: "/refund-policy" },
            ].map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className="hover:text-accent transition">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-accent mb-3">Contact Info</h4>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <a href={`mailto:${BUSINESS_INFO.email}`} className="hover:text-accent transition">
                {BUSINESS_INFO.email}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-accent flex-shrink-0" />
              <span>{BUSINESS_INFO.phone}</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>{BUSINESS_INFO.operationalAddress}</span>
            </li>
            <li className="flex items-center gap-2">
              <Instagram className="w-4 h-4 text-accent flex-shrink-0" />
              <a
                href="https://www.instagram.com/getpawthentic/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent transition"
              >
                @getpawthentic
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-theme py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-secondary">
          <p>
            © {new Date().getFullYear()} {BUSINESS_INFO.legalEntityName}. All rights reserved.
          </p>
          <p>Prepaid orders only · Secure payments via Razorpay</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

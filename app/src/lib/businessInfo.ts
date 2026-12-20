/**
 * Central business details used across Contact Us and all legal/policy pages.
 * Before submitting Razorpay Live KYC, update `legalEntityName` and `operationalAddress`
 * to match your PAN / GST / business registration certificate exactly.
 */
export const BUSINESS_INFO = {
  brandName: "Pawthentic",
  legalEntityName: "Pawthentic",
  websiteUrl: "https://getpawthentic.com",
  email: "info@getpawthentic.com",
  phone: "+91-9181030800",
  whatsappDigits: "919181030800",
  supportHours: "Monday – Saturday, 10:00 AM – 6:00 PM IST",
  operationalAddress: "H. no-26, Namghar Path, Punjabari, Guwahati, Assam, PIN-781037",
  currency: "INR",
  shippingFeeInr: 20,
  freeShippingThresholdInr: 799,
  lastUpdated: "December 19, 2026",
} as const;

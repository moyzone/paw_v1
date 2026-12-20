export interface CourierOption {
  id: string;
  name: string;
  buildTrackingUrl: (trackingNumber: string) => string;
}

export const COURIERS: CourierOption[] = [
  {
    id: "DTDC",
    name: "DTDC",
    buildTrackingUrl: (awb) =>
      `https://www.dtdc.com/tracking/shipment-tracking.html?ref_no=${encodeURIComponent(awb.trim())}`,
  },
  {
    id: "BLUE_DART",
    name: "Blue Dart",
    buildTrackingUrl: (awb) =>
      `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encodeURIComponent(awb.trim())}`,
  },
  {
    id: "DELHIVERY",
    name: "Delhivery",
    buildTrackingUrl: (awb) =>
      `https://www.delhivery.com/track/package/${encodeURIComponent(awb.trim())}`,
  },
  {
    id: "XPRESSBEES",
    name: "Xpressbees",
    buildTrackingUrl: (awb) =>
      `https://www.xpressbees.com/shipment/tracking?awbNo=${encodeURIComponent(awb.trim())}`,
  },
  {
    id: "ECOM_EXPRESS",
    name: "Ecom Express",
    buildTrackingUrl: (awb) =>
      `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(awb.trim())}`,
  },
  {
    id: "INDIA_POST",
    name: "India Post",
    buildTrackingUrl: () =>
      `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx`,
  },
  {
    id: "SHADOWFAX",
    name: "Shadowfax",
    buildTrackingUrl: (awb) =>
      `https://tracker.shadowfax.in/#/track/${encodeURIComponent(awb.trim())}`,
  },
];

export const DEFAULT_COURIER_NAME = "DTDC";

export function findCourierByName(name: string | null | undefined): CourierOption | undefined {
  if (!name) return undefined;
  const normalized = name.trim().toLowerCase();
  return COURIERS.find(
    (c) => c.name.toLowerCase() === normalized || c.id.toLowerCase() === normalized
  );
}

/**
 * Generates the official live tracking URL for a known courier + tracking ID,
 * falling back to a custom URL if provided.
 */
export function resolveTrackingUrl(
  courierName: string | null | undefined,
  trackingNumber: string | null | undefined,
  customTrackingUrl?: string | null
): string | null {
  const cleanCustom = customTrackingUrl?.trim();
  if (cleanCustom) return cleanCustom;

  const cleanAwb = trackingNumber?.trim();
  if (!cleanAwb) return null;

  const courier = findCourierByName(courierName);
  if (courier) {
    return courier.buildTrackingUrl(cleanAwb);
  }

  return null;
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting Payment",
  CONFIRMED: "Order Received",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function getOrderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] || status.replace(/_/g, " ");
}

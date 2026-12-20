"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Package,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { resolveTrackingUrl } from "@/lib/couriers";

interface OrderTrackingCardProps {
  orderStatus: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
}

const STEPS = [
  { key: "CONFIRMED", label: "Order Received", Icon: CheckCircle2 },
  { key: "PACKED", label: "Packed", Icon: Package },
  { key: "SHIPPED", label: "Shipped", Icon: Truck },
  { key: "DELIVERED", label: "Delivered", Icon: PackageCheck },
] as const;

function getStepIndex(status: string): number {
  switch (status) {
    case "CONFIRMED":
      return 0;
    case "PACKED":
      return 1;
    case "SHIPPED":
      return 2;
    case "DELIVERED":
      return 3;
    default:
      return -1;
  }
}

export default function OrderTrackingCard({
  orderStatus,
  courierName,
  trackingNumber,
  trackingUrl,
}: OrderTrackingCardProps) {
  const [copied, setCopied] = useState(false);

  const activeIdx = getStepIndex(orderStatus);
  const liveUrl = resolveTrackingUrl(courierName, trackingNumber, trackingUrl);
  const hasTracking = Boolean(trackingNumber && trackingNumber.trim());

  const handleCopy = async () => {
    if (!trackingNumber) return;
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="bg-white border border-theme rounded-2xl p-6 space-y-6">
      <h2 className="text-lg font-bold">Order Progress &amp; Tracking</h2>

      {orderStatus === "CANCELLED" ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <XCircle size={20} className="shrink-0" />
          <span>This order was cancelled. Contact info@getpawthentic.com if you need help.</span>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {STEPS.map(({ key, label, Icon }, idx) => {
            const done = activeIdx >= idx;
            const current = activeIdx === idx;
            return (
              <div key={key} className="flex flex-col items-center text-center relative">
                {idx > 0 && (
                  <div
                    className={`hidden sm:block absolute top-5 -left-1/2 w-full h-0.5 -z-0 ${
                      activeIdx >= idx ? "bg-black" : "bg-gray-200"
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition ${
                    done
                      ? "bg-black border-black text-white"
                      : "bg-white border-gray-200 text-gray-400"
                  } ${current ? "ring-4 ring-black/10" : ""}`}
                >
                  <Icon size={18} />
                </div>
                <p
                  className={`mt-2 text-xs font-semibold ${
                    done ? "text-black" : "text-secondary"
                  }`}
                >
                  {label}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Shipment Tracking Box */}
      {hasTracking ? (
        <div className="p-5 rounded-xl bg-gray-50 border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">
              Shipped via {courierName || "Courier Partner"}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base font-extrabold tracking-wide">
                {trackingNumber}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-theme bg-white text-xs font-medium hover:bg-gray-100 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-green-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={13} /> Copy ID
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-secondary">
              Click below to view live courier tracking updates on{" "}
              <strong>{courierName || "the courier's"}</strong> website.
            </p>
          </div>

          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-black text-white text-sm font-semibold hover:opacity-90 transition shrink-0"
            >
              Track Live on {courierName || "Courier"} <ExternalLink size={15} />
            </a>
          )}
        </div>
      ) : (
        orderStatus !== "CANCELLED" &&
        orderStatus !== "PENDING_PAYMENT" && (
          <p className="text-xs text-secondary bg-gray-50 border border-theme rounded-xl px-4 py-3">
            Your tracking link will appear right here as soon as your order is handed over to our
            shipping partner.
          </p>
        )
      )}
    </div>
  );
}

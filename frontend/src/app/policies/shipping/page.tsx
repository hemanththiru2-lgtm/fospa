import type { Metadata } from "next";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Shipping Policy",
};

export default function ShippingPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-6">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        Customer Care Policy
      </p>
      <h1 className="font-display text-4xl font-normal">Shipping Policy</h1>
      <div className="space-y-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
        <p>
          All {storeConfig.appName} direct-to-consumer orders are dispatched after
          WhatsApp order confirmation and payment verification.
        </p>
        <p>
          <strong>Current Configurable Placeholder Rates:</strong> Standard delivery
          is {formatINR(storeConfig.shipping.flatFee)} for orders below{" "}
          {formatINR(storeConfig.shipping.freeThreshold)}, and complimentary for
          orders of {formatINR(storeConfig.shipping.freeThreshold)} and above.
        </p>
        <p>
          Final shipping timelines and courier partner rules will be updated once
          confirmed by the business owner.
        </p>
      </div>
    </div>
  );
}

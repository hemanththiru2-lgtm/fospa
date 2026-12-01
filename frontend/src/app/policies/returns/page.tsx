import type { Metadata } from "next";
import { storeConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Returns & Exchanges",
};

export default function ReturnsPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-6">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        Customer Care Policy
      </p>
      <h1 className="font-display text-4xl font-normal">Returns &amp; Exchanges</h1>
      <div className="space-y-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
        <p>
          Unused garments with original tags and packaging intact are eligible for
          size exchanges or return review subject to {storeConfig.appName}&apos;s final
          return window policy.
        </p>
        <p>
          To initiate a size exchange or return request, contact{" "}
          {storeConfig.supportEmail} or message {storeConfig.whatsappNumber} with your
          Order ID.
        </p>
      </div>
    </div>
  );
}

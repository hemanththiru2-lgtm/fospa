import type { Metadata } from "next";
import { storeConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-6">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        Customer Care Policy
      </p>
      <h1 className="font-display text-4xl font-normal">Privacy Policy</h1>
      <div className="space-y-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
        <p>
          {storeConfig.appName} collects only the customer details strictly required
          to confirm and deliver retail orders (name, phone number, delivery
          address, and pincode).
        </p>
        <p>
          We never store payment card numbers on our servers. For privacy enquiries,
          write to {storeConfig.supportEmail}.
        </p>
      </div>
    </div>
  );
}

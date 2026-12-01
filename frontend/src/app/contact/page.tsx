import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { storeConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Contact & Customer Care",
  description:
    "Reach the FOSPA direct-to-consumer support team for sizing assistance, order updates, and product care questions.",
};

export default function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-3 border-b border-[var(--border-hairline)] pb-8">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          Direct-to-Consumer Support
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal">
          Contact {storeConfig.appName}
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
          Have a question regarding garment sizing, fabric care, or an existing
          retail order? Connect with our customer care team through any of the
          configurable channels below.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
          <MessageCircle className="w-5 h-5 text-[var(--ink-primary)]" strokeWidth={1.5} />
          <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
            WhatsApp Order Support
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            {storeConfig.whatsappNumber}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Primary channel for order confirmations and UPI payment links.
          </p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
          <Mail className="w-5 h-5 text-[var(--ink-primary)]" strokeWidth={1.5} />
          <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
            Email Support
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            {storeConfig.supportEmail}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            For order assistance, sizing queries, and exchange requests.
          </p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
          <Phone className="w-5 h-5 text-[var(--ink-primary)]" strokeWidth={1.5} />
          <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
            Customer Care Line
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            {storeConfig.supportPhone}
          </p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
          <MapPin className="w-5 h-5 text-[var(--ink-primary)]" strokeWidth={1.5} />
          <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
            Atelier Address
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {storeConfig.businessAddress}
          </p>
        </div>
      </div>
    </div>
  );
}

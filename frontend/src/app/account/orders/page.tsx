"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { OrderResponse } from "@/services/catalog";
import { fetchCustomerOrders } from "@/services/customer-auth";

const PROGRESS_STEPS = [
  "Pending Confirmation",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
];

export default function AccountOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCustomerOrders()
      .then(setOrders)
      .catch(() => router.replace("/account"))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Shopping
          </p>
          <h1 className="font-display text-3xl font-normal mt-1">
            Orders &amp; Progress
          </h1>
        </div>
        <Link href="/account" className="text-xs uppercase tracking-[0.14em] underline">
          &larr; Back to Account
        </Link>
      </div>

      {loading ? (
        <div className="h-48 bg-[var(--bg-stone)] animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center space-y-4">
          <p className="text-sm text-[var(--ink-muted)]">
            You haven&apos;t placed any orders yet.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em]"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((o) => {
            const currentIdx = PROGRESS_STEPS.indexOf(o.orderStatus);
            const isCancelled = o.orderStatus === "Cancelled";
            return (
              <div
                key={o.id}
                className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <div>
                    <p className="font-medium text-sm">{o.orderNumber}</p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Placed on {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 border border-[var(--border-hairline)]">
                      {o.orderStatus}
                    </span>
                    <span className="px-2.5 py-1 border border-[var(--border-hairline)]">
                      {o.paymentStatus}
                    </span>
                  </div>
                </div>

                {/* Order Progress Bar */}
                {isCancelled ? (
                  <p className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2">
                    This order was cancelled.
                  </p>
                ) : (
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {PROGRESS_STEPS.map((step, idx) => {
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 ${
                              reached
                                ? "bg-[var(--ink-primary)]"
                                : "bg-[var(--border-hairline)]"
                            }`}
                          />
                          <p
                            className={`text-[10px] uppercase tracking-[0.08em] ${
                              reached
                                ? "text-[var(--ink-primary)] font-semibold"
                                : "text-[var(--ink-muted)]"
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="text-xs space-y-1 text-[var(--ink-secondary)]">
                  {o.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.productName} ({it.size} · {it.colour}) × {it.quantity}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatINR(Number(it.lineTotal))}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">
                    Total: {formatINR(Number(o.totalAmount))}
                  </span>
                  <a
                    href={o.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Open WhatsApp Summary</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

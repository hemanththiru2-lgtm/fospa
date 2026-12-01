"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, IndianRupee, Package, ShoppingBag } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { formatINR } from "@/lib/format";
import { type DashboardOverview, fetchDashboardOverview } from "@/services/admin";

export default function AdminOverviewPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardOverview()
      .then(setData)
      .catch((err) => setError(err?.message || "Failed to load dashboard"));
  }, []);

  return (
    <AdminShell>
      <div className="space-y-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Operations Overview
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">Dashboard</h1>
        </div>

        {error && (
          <p className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] p-3">
            {error}
          </p>
        )}

        {!data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-28 bg-[var(--bg-stone)] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <MetricCard
                label="Verified Revenue"
                value={formatINR(Number(data.verifiedRevenue))}
                icon={<IndianRupee className="w-4 h-4" />}
              />
              <MetricCard
                label="Total Orders"
                value={String(data.totalOrders)}
                icon={<ShoppingBag className="w-4 h-4" />}
              />
              <MetricCard
                label="Pending Orders"
                value={String(data.pendingOrders)}
                icon={<Clock className="w-4 h-4" />}
              />
              <MetricCard
                label="Completed"
                value={String(data.completedOrders)}
                icon={<CheckCircle2 className="w-4 h-4" />}
              />
              <MetricCard
                label="Catalog Products"
                value={String(data.totalProducts)}
                icon={<Package className="w-4 h-4" />}
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="text-xs uppercase tracking-[0.16em] font-semibold">
                    Recent Orders
                  </h2>
                  <Link
                    href="/admin/orders"
                    className="text-xs uppercase tracking-[0.12em] underline"
                  >
                    View All
                  </Link>
                </div>
                {data.recentOrders.length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)] py-4">No orders yet.</p>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)] text-sm">
                    {data.recentOrders.map((o) => (
                      <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium">{o.orderNumber}</p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {o.customerName} · {o.orderStatus} · {o.paymentStatus}
                          </p>
                        </div>
                        <span className="tabular-nums font-medium">
                          {formatINR(Number(o.totalAmount))}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Low-Stock Alerts ({data.lowStockItems.length})</span>
                  </h2>
                  <Link
                    href="/admin/inventory"
                    className="text-xs uppercase tracking-[0.12em] underline"
                  >
                    Manage Stock
                  </Link>
                </div>
                {data.lowStockItems.length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)] py-4">
                    All variants are adequately stocked.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)] text-sm max-h-80 overflow-y-auto">
                    {data.lowStockItems.slice(0, 8).map((item) => (
                      <div
                        key={item.variantId}
                        className="py-2.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{item.productName}</p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {item.size} · {item.colour} ({item.sku})
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold tabular-nums px-2 py-0.5 border ${
                            item.stockQuantity === 0
                              ? "border-[#f5c2c2] bg-[#fdf2f2] text-[var(--accent-danger)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                          }`}
                        >
                          {item.stockQuantity} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2">
      <div className="flex items-center justify-between text-[var(--ink-muted)]">
        <span className="text-[11px] uppercase tracking-[0.14em]">{label}</span>
        {icon}
      </div>
      <p className="font-display text-2xl sm:text-3xl tabular-nums">{value}</p>
    </div>
  );
}

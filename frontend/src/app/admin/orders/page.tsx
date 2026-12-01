"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Download, Eye, Search } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";
import {
  fetchAdminOrders,
  recordOrderPayment,
  updateAdminOrderStatus,
} from "@/services/admin";
import type { OrderResponse } from "@/services/catalog";

const STATUSES = [
  "Pending Confirmation",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailOrder, setDetailOrder] = useState<OrderResponse | null>(null);
  const [payingOrder, setPayingOrder] = useState<OrderResponse | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [txRef, setTxRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminOrders({
        search,
        orderStatus: statusFilter || undefined,
      });
      setOrders(list);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setFeedback(null);
    await updateAdminOrderStatus(orderId, newStatus);
    setFeedback(`Order status updated to "${newStatus}".`);
    await loadOrders();
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingOrder) return;
    await recordOrderPayment(payingOrder.id, {
      amount: Number(payingOrder.totalAmount),
      paymentMethod,
      transactionReference: txRef.trim() || undefined,
      notes: payNotes.trim() || undefined,
    });
    setFeedback(`Payment verified for ${payingOrder.orderNumber}.`);
    setPayingOrder(null);
    setTxRef("");
    setPayNotes("");
    await loadOrders();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Fulfilment &amp; Payment Verification
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">Orders</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order #, name, phone..."
                className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[var(--ink-primary)]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:outline-none"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <a
              href={`${storeConfig.apiBaseUrl}/admin/exports/orders.xlsx`}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs uppercase tracking-[0.12em] hover:border-[var(--ink-primary)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel (.xlsx)</span>
            </a>
          </div>
        </div>

        {feedback && (
          <p className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
            {feedback}
          </p>
        )}

        {loading ? (
          <div className="h-64 bg-[var(--bg-stone)] animate-pulse" />
        ) : orders.length === 0 ? (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--ink-muted)]">
            No matching orders found.
          </div>
        ) : (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  <th className="p-4 font-medium">Order</th>
                  <th className="p-4 font-medium">Customer</th>
                  <th className="p-4 font-medium">Items</th>
                  <th className="p-4 font-medium">Total</th>
                  <th className="p-4 font-medium">Payment</th>
                  <th className="p-4 font-medium">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {orders.map((o) => (
                  <tr key={o.id} className="align-top">
                    <td className="p-4">
                      <p className="font-medium">{o.orderNumber}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {new Date(o.createdAt).toLocaleDateString("en-IN")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setDetailOrder(o)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] underline"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Details</span>
                      </button>
                    </td>
                    <td className="p-4">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{o.customerPhone}</p>
                      <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                        {o.shippingCity}, {o.shippingState} - {o.shippingPincode}
                      </p>
                    </td>
                    <td className="p-4 text-xs space-y-1">
                      {o.items.map((it) => (
                        <div key={it.id}>
                          {it.productName} ({it.size} · {it.colour}) × {it.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="p-4 tabular-nums font-medium">
                      {formatINR(Number(o.totalAmount))}
                    </td>
                    <td className="p-4">
                      <span className="inline-block text-xs px-2 py-0.5 border border-[var(--border-hairline)] mb-2">
                        {o.paymentStatus}
                      </span>
                      {o.paymentStatus !== "Paid" && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setPayingOrder(o)}
                            className="text-xs uppercase tracking-[0.12em] underline inline-flex items-center gap-1 hover:opacity-75"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verify Payment</span>
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {detailOrder && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Order Details
                  </p>
                  <h2 className="font-display text-2xl">{detailOrder.orderNumber}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="text-xs uppercase tracking-[0.12em] underline"
                >
                  Close
                </button>
              </div>
              <div className="text-xs space-y-1">
                <p>
                  <strong>Customer:</strong> {detailOrder.customerName} ({detailOrder.customerPhone})
                </p>
                <p>
                  <strong>Shipping:</strong> {detailOrder.shippingAddressLine1},{" "}
                  {detailOrder.shippingCity}, {detailOrder.shippingState} -{" "}
                  {detailOrder.shippingPincode}
                </p>
                <p>
                  <strong>Status:</strong> {detailOrder.orderStatus} ·{" "}
                  <strong>Payment:</strong> {detailOrder.paymentStatus}
                </p>
              </div>
              <div className="border-t border-b border-[var(--border-hairline)] py-3 space-y-1.5 text-xs">
                {detailOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.productName} ({it.size} / {it.colour}) × {it.quantity}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatINR(Number(it.lineTotal))}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatINR(Number(detailOrder.totalAmount))}
                  </span>
                </div>
              </div>
              {detailOrder.whatsappMessage && (
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    WhatsApp Order Snapshot
                  </p>
                  <pre className="text-[11px] whitespace-pre-wrap bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3 font-sans">
                    {detailOrder.whatsappMessage}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {payingOrder && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <form
              onSubmit={handleVerifyPayment}
              className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4"
            >
              <h2 className="font-display text-2xl">
                Verify Payment · {payingOrder.orderNumber}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Amount: <strong>{formatINR(Number(payingOrder.totalAmount))}</strong>
              </p>

              <div className="space-y-1">
                <label className="block text-xs uppercase tracking-[0.12em]">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Payment Link">Payment Link</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs uppercase tracking-[0.12em]">
                  Transaction / UTR Reference
                </label>
                <input
                  type="text"
                  required
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="e.g. UPI-412398765432"
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs uppercase tracking-[0.12em]">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingOrder(null)}
                  className="px-4 py-2 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.12em]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.12em] font-semibold"
                >
                  Mark as Paid
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

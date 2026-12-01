"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { formatINR } from "@/lib/format";
import { ApiError } from "@/services/api-client";
import { type TrackOrderStatus, trackOrderStatus } from "@/services/customer-auth";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackOrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await trackOrderStatus(orderNumber, phone);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Order not found. Please verify your Order Reference and 10-digit phone."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-14 sm:py-20 space-y-8">
      <div className="space-y-2 text-center">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          Order Lookup
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal">
          Track Your Order
        </h1>
        <p className="text-xs text-[var(--ink-secondary)]">
          Enter your FOSPA order reference (e.g. FSP-20261201-XXXXXX) and mobile number.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4"
      >
        {error && (
          <p
            role="alert"
            className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className="space-y-1">
          <label className="block text-xs uppercase tracking-[0.12em]">
            Order Reference *
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="FSP-20261201-XXXXXX"
            className="w-full border border-[var(--border-hairline)] px-3 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs uppercase tracking-[0.12em]">
            Mobile Number *
          </label>
          <input
            type="tel"
            required
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full border border-[var(--border-hairline)] px-3 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{loading ? "Checking..." : "Check Status"}</span>
        </button>
      </form>

      {result && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Order Reference</span>
            <span className="font-medium">{result.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Order Status</span>
            <span className="font-semibold">{result.orderStatus}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Payment Status</span>
            <span className="font-semibold">{result.paymentStatus}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Order Total</span>
            <span className="tabular-nums font-medium">
              {formatINR(Number(result.totalAmount))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Placed On</span>
            <span>{new Date(result.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
        </div>
      )}
    </div>
  );
}

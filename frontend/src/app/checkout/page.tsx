"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, MapPin, MessageCircle } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { formatINR } from "@/lib/format";
import { ApiError } from "@/services/api-client";
import { type OrderResponse, submitCheckoutOrder } from "@/services/catalog";
import {
  type CustomerAddress,
  fetchCustomerAddresses,
  fetchCustomerMe,
} from "@/services/customer-auth";

export default function CheckoutPage() {
  const { items, subtotal, shippingFee, total, isHydrated, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [instructions, setInstructions] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `fospa-${Date.now()}`
  );
  const [createdOrder, setCreatedOrder] = useState<OrderResponse | null>(null);

  useEffect(() => {
    fetchCustomerMe()
      .then((me) => {
        if (me.fullName) setCustomerName((prev) => prev || me.fullName || "");
        if (me.phone) setPhone((prev) => prev || me.phone || "");
        return fetchCustomerAddresses();
      })
      .then((addrs) => setSavedAddresses(addrs))
      .catch(() => {});
  }, []);

  const applySavedAddress = (addr: CustomerAddress) => {
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setAddressLine1(addr.line1);
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError("Your shopping bag is empty.");
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!addressLine1.trim() || addressLine1.trim().length < 5) {
      setError("Please enter your street / house delivery address.");
      return;
    }
    if (!city.trim() || city.trim().length < 2) {
      setError("Please enter your city.");
      return;
    }
    if (!stateName.trim() || stateName.trim().length < 2) {
      setError("Please enter your state.");
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError("Please enter a valid 6-digit Indian pincode.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const order = await submitCheckoutOrder({
        idempotencyKey,
        customerName: customerName.trim(),
        customerPhone: phone.trim(),
        shippingAddressLine1: addressLine1.trim(),
        shippingCity: city.trim(),
        shippingState: stateName.trim(),
        shippingPincode: pincode.trim(),
        deliveryInstructions: instructions.trim() || undefined,
        items: items.map((it) => ({
          variantId: it.variantId,
          quantity: it.quantity,
        })),
      });
      setCreatedOrder(order);
      clearCart();
      // Auto-open WhatsApp Business with pre-filled order summary
      if (order.whatsappUrl) {
        window.open(order.whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError(
          "Unable to reach the order server right now. Please ensure the backend API is running and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-48 bg-[var(--bg-stone)] animate-pulse" />
      </div>
    );
  }

  if (createdOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[var(--ink-primary)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                Order Reference: {createdOrder.orderNumber}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-normal">
                Order Placed — Redirecting to WhatsApp
              </h1>
            </div>
          </div>

          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            Status: <strong>{createdOrder.orderStatus}</strong> · Payment:{" "}
            <strong>{createdOrder.paymentStatus}</strong>. WhatsApp should open
            automatically with your itemised summary. If it didn&apos;t open, click
            below.
          </p>

          <div className="text-xs text-[var(--ink-secondary)] bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-4 space-y-1">
            <p className="uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              Delivering To
            </p>
            <p className="font-medium text-[var(--ink-primary)]">
              {createdOrder.customerName} · +91 {createdOrder.customerPhone}
            </p>
            <p>
              {createdOrder.shippingAddressLine1}, {createdOrder.shippingCity},{" "}
              {createdOrder.shippingState} - {createdOrder.shippingPincode}
            </p>
          </div>

          <div className="border-t border-b border-[var(--border-hairline)] py-4 space-y-2 text-sm">
            {createdOrder.items.map((it) => (
              <div key={it.id} className="flex justify-between gap-4">
                <span>
                  {it.productName} ({it.size} · {it.colour}) × {it.quantity}
                </span>
                <span className="tabular-nums font-medium">
                  {formatINR(Number(it.lineTotal))}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between font-semibold">
              <span>Server-Verified Total</span>
              <span className="tabular-nums">{formatINR(Number(createdOrder.totalAmount))}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={createdOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3.5 px-6 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link
              href="/account/orders"
              className="py-3.5 px-6 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.16em] font-medium text-center hover:border-[var(--ink-primary)]"
            >
              Track Order
            </Link>
            <Link
              href="/shop"
              className="py-3.5 px-6 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.16em] font-medium text-center hover:border-[var(--ink-primary)]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="pb-6 mb-8 border-b border-[var(--border-hairline)] space-y-2">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          WhatsApp Business Order Flow
        </p>
        <h1 className="font-display text-4xl font-normal">Checkout</h1>
      </div>

      {items.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center space-y-4">
          <p className="font-display text-2xl">Your bag is empty</p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em]"
          >
            Return to Shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <form
            onSubmit={handlePlaceOrder}
            className="lg:col-span-7 space-y-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 sm:p-8"
          >
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-3 border-b border-[var(--border-hairline)]">
              Delivery Information
            </h2>

            {savedAddresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Use Saved Address</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="text-left border border-[var(--border-hairline)] px-3 py-2 text-xs hover:border-[var(--ink-primary)] transition-colors"
                    >
                      <span className="font-medium block">{addr.fullName}</span>
                      <span className="text-[var(--ink-muted)]">
                        {addr.city} - {addr.pincode}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2"
              >
                {error}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="chk-name" className="block text-xs uppercase tracking-[0.12em]">
                Customer Full Name *
              </label>
              <input
                id="chk-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-phone" className="block text-xs uppercase tracking-[0.12em]">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-pincode" className="block text-xs uppercase tracking-[0.12em]">
                  Pincode *
                </label>
                <input
                  id="chk-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="6-digit pincode"
                  className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="chk-address" className="block text-xs uppercase tracking-[0.12em]">
                Street / House Address *
              </label>
              <input
                id="chk-address"
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="House/Flat No., Street, Area"
                className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-city" className="block text-xs uppercase tracking-[0.12em]">
                  City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="chk-state" className="block text-xs uppercase tracking-[0.12em]">
                  State *
                </label>
                <input
                  id="chk-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="chk-notes" className="block text-xs uppercase tracking-[0.12em]">
                Delivery Instructions (Optional)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Preferred delivery window or landmark note"
                className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isSubmitting ? "Creating Order..." : "Place Order & Open WhatsApp"}</span>
            </button>
          </form>

          <div className="lg:col-span-5">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-3 border-b border-[var(--border-hairline)]">
                Items in Bag ({items.length})
              </h2>
              <ul className="divide-y divide-[var(--border-hairline)] text-sm">
                {items.map((item) => (
                  <li key={item.variantId} className="py-3 flex justify-between gap-4">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {item.size} &middot; {item.colour.name} &middot; Qty{" "}
                        {item.quantity}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5 text-sm">
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>Shipping (Estimated)</span>
                  <span className="tabular-nums">
                    {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-base pt-2 border-t border-[var(--border-hairline)]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatINR(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

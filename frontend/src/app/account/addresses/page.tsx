"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  type CustomerAddress,
  createCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
} from "@/services/customer-auth";

export default function SavedAddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchCustomerAddresses();
      setAddresses(list);
    } catch {
      router.replace("/account");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCustomerAddress({
      fullName,
      phone,
      line1,
      city,
      state: stateName,
      pincode,
    });
    setFullName("");
    setPhone("");
    setLine1("");
    setCity("");
    setStateName("");
    setPincode("");
    setAdding(false);
    await load();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Account
          </p>
          <h1 className="font-display text-3xl font-normal mt-1">
            Saved Addresses
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.12em]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Address</span>
          </button>
          <Link href="/account" className="text-xs uppercase tracking-[0.14em] underline">
            &larr; Back
          </Link>
        </div>
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Recipient Name"
              className="border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit Mobile"
              className="border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            required
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            placeholder="House / Street / Area"
            className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="State"
              className="border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="6-digit Pincode"
              className="border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold"
          >
            Save Address
          </button>
        </form>
      )}

      {loading ? (
        <div className="h-40 bg-[var(--bg-stone)] animate-pulse" />
      ) : addresses.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
          No saved addresses yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-1.5 text-sm"
            >
              <div className="flex items-start justify-between">
                <p className="font-semibold">{addr.fullName}</p>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCustomerAddress(addr.id);
                    await load();
                  }}
                  className="text-[var(--accent-danger)]"
                  title="Delete address"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">{addr.line1}</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                {addr.city}, {addr.state} - {addr.pincode}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">+91 {addr.phone}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

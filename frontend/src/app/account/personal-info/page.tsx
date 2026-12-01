"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/services/api-client";
import { fetchCustomerMe, updateCustomerMe } from "@/services/customer-auth";

export default function PersonalInfoPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [anniversary, setAnniversary] = useState("");
  const [gender, setGender] = useState("Male");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomerMe()
      .then((me) => {
        setEmail(me.email || "");
        setFullName(me.fullName || "");
        setPhone(me.phone || "");
        setDob(me.dob || "");
        setAnniversary(me.anniversary || "");
        setGender(me.gender || "Male");
      })
      .catch(() => router.replace("/account"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await updateCustomerMe({
        fullName: fullName.trim(),
        phone: phone.trim(),
        dob: dob.trim(),
        anniversary: anniversary.trim(),
        gender,
      });
      setFeedback("Personal information saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="h-64 bg-[var(--bg-stone)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Account
          </p>
          <h1 className="font-display text-3xl font-normal mt-1">
            Personal Information
          </h1>
        </div>
        <Link href="/account" className="text-xs uppercase tracking-[0.14em] underline">
          &larr; Back
        </Link>
      </div>

      {error && (
        <p className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] p-3">
          {error}
        </p>
      )}
      {feedback && (
        <p className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          {feedback}
        </p>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <input
          type="email"
          value={email}
          disabled
          aria-label="Email address"
          className="w-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--ink-muted)]"
        />

        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full Name"
          aria-label="Full Name"
          className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
        />

        <input
          type="tel"
          required
          maxLength={10}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile Number"
          aria-label="Mobile Number"
          className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
        />

        <div className="pt-3 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Other
          </p>

          <input
            type="text"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            placeholder="Date of Birth (DD/MM/YYYY)"
            aria-label="Date of Birth"
            className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
          />

          <input
            type="text"
            value={anniversary}
            onChange={(e) => setAnniversary(e.target.value)}
            placeholder="Anniversary (Optional)"
            aria-label="Anniversary"
            className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
          />

          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            aria-label="Gender"
            className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>

          <p className="text-xs text-[var(--ink-muted)]">
            We use your details to unlock personalized size recommendations and exclusive offers tailored just for you.
          </p>
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <Link
            href="/account"
            className="block w-full py-3 border border-[var(--ink-primary)] text-center text-xs uppercase tracking-[0.16em] font-medium hover:bg-[var(--bg-subtle)]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

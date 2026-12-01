"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { adminLogin } from "@/services/admin";
import { ApiError } from "@/services/api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminLogin(email.trim(), password);
      router.replace("/admin");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to connect to the backend API (port 8000).");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 space-y-6">
        <div className="space-y-1 text-center">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            FOSPA D2C Operations
          </p>
          <h1 className="font-display text-3xl font-normal">Admin Sign In</h1>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="adm-email" className="block text-xs uppercase tracking-[0.12em]">
              Admin Email
            </label>
            <input
              id="adm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@fospa.in"
              className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adm-pass" className="block text-xs uppercase tracking-[0.12em]">
              Password
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ink-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[var(--border-hairline)]">
          <Link
            href="/"
            className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

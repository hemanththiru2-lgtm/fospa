"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Star,
  User,
} from "lucide-react";
import { ApiError } from "@/services/api-client";
import {
  type CustomerUser,
  fetchCustomerMe,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
} from "@/services/customer-auth";

export default function CustomerAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "register">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCustomerMe()
      .then((me) => setUser(me))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await loginCustomer(email.trim(), password);
        router.push(res.redirectTo || "/");
      } else {
        await registerCustomer({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Authentication failed. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutCustomer().catch(() => {});
    setUser(null);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="h-48 bg-[var(--bg-stone)] animate-pulse" />
      </div>
    );
  }

  if (user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Member Account
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">
              {user.fullName || "My Account"}
            </h1>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              {user.email} {user.phone ? `· +91 ${user.phone}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.12em] hover:border-[var(--ink-primary)] self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* ACCOUNT SECTION */}
        <section className="space-y-3">
          <h2 className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Account
          </h2>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
            <AccountRow
              href="/account/personal-info"
              icon={<User className="w-4 h-4" strokeWidth={1.5} />}
              label="Personal Information"
            />
            <AccountRow
              href="/account/addresses"
              icon={<MapPin className="w-4 h-4" strokeWidth={1.5} />}
              label="Saved Addresses"
            />
          </div>
        </section>

        {/* SHOPPING SECTION */}
        <section className="space-y-3">
          <h2 className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Shopping
          </h2>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
            <AccountRow
              href="/account/orders"
              icon={<Package className="w-4 h-4" strokeWidth={1.5} />}
              label="Orders"
            />
            <AccountRow
              href="/account/orders?filter=refunds"
              icon={<RotateCcw className="w-4 h-4" strokeWidth={1.5} />}
              label="Refunds"
            />
            <AccountRow
              href="/account/orders"
              icon={<Star className="w-4 h-4" strokeWidth={1.5} />}
              label="Rate & Review"
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            FOSPA Storefront
          </p>
          <h1 className="font-display text-3xl font-normal">
            {mode === "login" ? "Sign In" : "Create Account"}
          </h1>
        </div>

        <div className="grid grid-cols-2 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.14em]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2.5 ${
              mode === "login"
                ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] font-semibold"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2.5 ${
              mode === "register"
                ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] font-semibold"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="space-y-1">
                <label className="block text-xs uppercase tracking-[0.12em]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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
                  placeholder="10-digit mobile"
                  className="w-full border border-[var(--border-hairline)] px-3 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em]">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[var(--border-hairline)] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em]">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[var(--border-hairline)] px-3 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <User className="w-3.5 h-3.5" />
            <span>
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </span>
          </button>
        </form>

        <div className="pt-3 border-t border-[var(--border-hairline)] text-center text-xs text-[var(--ink-muted)]">
          <Link href="/track-order" className="underline">
            Check order status without signing in &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

function AccountRow({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between px-5 py-4 hover:bg-[var(--bg-subtle)] transition-colors"
    >
      <div className="flex items-center gap-3.5 text-xs uppercase tracking-[0.14em] text-[var(--ink-primary)]">
        <span className="text-[var(--ink-secondary)]">{icon}</span>
        <span>{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.5} />
    </Link>
  );
}

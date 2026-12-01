import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        404
      </p>
      <h1 className="font-display text-4xl font-normal">Page Not Found</h1>
      <p className="text-sm text-[var(--ink-secondary)]">
        The garment or page you are looking for is unavailable.
      </p>
      <Link
        href="/"
        className="inline-block px-7 py-3.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em]"
      >
        Return Home
      </Link>
    </div>
  );
}

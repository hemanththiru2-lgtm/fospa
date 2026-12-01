import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
      <div className="space-y-1.5 max-w-xl">
        {eyebrow && (
          <p className="text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink-primary)]">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-[var(--ink-primary)] hover:opacity-70 transition-opacity shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

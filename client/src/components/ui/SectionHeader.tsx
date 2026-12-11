import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionHref?: string;
  onActionClick?: () => void;
  align?: "left" | "center";
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionHref,
  onActionClick,
  align = "left",
}: SectionHeaderProps) {
  if (align === "center") {
    return (
      <div className="text-center max-w-xl mx-auto mb-10">
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.26em] text-burgundy mb-2">
          <span className="w-5 h-px bg-champagne" />
          {eyebrow}
          <span className="w-5 h-px bg-champagne" />
        </p>
        <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-espresso tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted mt-2.5 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-end justify-between gap-4 mb-8">
      <div>
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.26em] text-burgundy mb-1.5">
          <span className="w-4 h-px bg-champagne" />
          {eyebrow}
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted mt-1.5">{subtitle}</p>
        )}
      </div>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          onClick={onActionClick}
          className="group text-xs sm:text-sm font-semibold text-burgundy hover:text-burgundy-hover inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

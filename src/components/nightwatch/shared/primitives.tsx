"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Stat card & empty state primitives
// ═══════════════════════════════════════════════════════════════

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type StatTone = "default" | "green" | "amber" | "red" | "purple";

const TONE_STYLE: Record<StatTone, { value: string; icon: string; ring: string }> = {
  default: {
    value: "text-foreground",
    icon: "text-muted-foreground",
    ring: "bg-slate-500/10 text-slate-300 border-slate-400/20",
  },
  green: {
    value: "text-[#4ade80]",
    icon: "text-[#4ade80]",
    ring: "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/30",
  },
  amber: {
    value: "text-[#fbbf24]",
    icon: "text-[#fbbf24]",
    ring: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30",
  },
  red: {
    value: "text-[#f87171]",
    icon: "text-[#f87171]",
    ring: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30",
  },
  purple: {
    value: "text-[#c084fc]",
    icon: "text-[#c084fc]",
    ring: "bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/30",
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
  sub,
  onClick,
  className,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
  sub?: string;
  onClick?: () => void;
  className?: string;
}) {
  const style = TONE_STYLE[tone];
  const interactive = Boolean(onClick);
  return (
    <Card
      className={cn(
        "nw-card-glow bg-[#171722] border border-border/60 transition-all duration-200",
        interactive &&
          "cursor-pointer hover:border-[#A855F7]/40 hover:bg-[#1a1a27] hover:shadow-[0_0_24px_rgba(168,85,247,0.08)]",
        className
      )}
      onClick={onClick}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      aria-label={`${label}: ${value}${sub ? ` — ${sub}` : ""}`}
    >
      <CardContent className="p-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className={cn("mt-1.5 font-mono text-2xl font-semibold tabular-nums leading-none", style.value)}>
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-muted-foreground truncate">{sub}</p>}
        </div>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
            style.ring
          )}
        >
          <Icon className="h-4.5 w-4.5" size={18} aria-hidden />
        </div>
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-[#14141f]/60 px-6 py-12 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#A855F7]/25 bg-[#A855F7]/5">
        <Icon className="h-5 w-5 text-[#A855F7]" aria-hidden />
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description && (
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-[#c084fc]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

"use client";

import type { ChangeStatus } from "@changeripple-core/types";
import { cn } from "@/lib/utils";

// Explicit class maps (no dynamic Tailwind class names).

const STATUS_STYLES: Record<ChangeStatus, string> = {
  DRAFT: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  IN_REVIEW: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  ANALYZED: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  APPROVED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  CLOSED: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
};

export function StatusPill({ status }: { status: ChangeStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT,
      )}
    >
      {status}
    </span>
  );
}

const RISK_STYLES: Record<string, string> = {
  HIGH: "border-red-500/30 bg-red-500/10 text-red-300",
  MEDIUM: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  LOW: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

export function RiskPill({ level }: { level: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        RISK_STYLES[level] ?? RISK_STYLES.LOW,
      )}
    >
      {level} risk
    </span>
  );
}

export function CategoryPill({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-slate-300">
      {category}
    </span>
  );
}

export function SeedTag() {
  return (
    <span
      title="Synthetic demonstration record — seeded for the sandbox demo"
      className="ml-2 inline-flex shrink-0 items-center rounded border border-amber-500/30 bg-amber-500/10 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-amber-300"
    >
      Seed
    </span>
  );
}

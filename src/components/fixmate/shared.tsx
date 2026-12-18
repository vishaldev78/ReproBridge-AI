"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Shared glass-UI primitives (PRD §7 visual theme)
// ═══════════════════════════════════════════════════════════════

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { InspectionComponent, SafetyLevel } from "@/lib/fixmate/data";
import {
  componentStatus,
  type ComponentStatus,
} from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";
import { COMPONENT_ICONS, DEFAULT_ICON } from "./icons";

type ChipTone = "neutral" | "cyan" | "green" | "amber" | "red";

const CHIP_TONES: Record<ChipTone, string> = {
  neutral: "border-white/15 bg-white/5 text-white/70",
  cyan: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
  green: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  amber: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  red: "border-red-400/40 bg-red-400/10 text-red-300",
};

export function Chip({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: ChipTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide",
        CHIP_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function GlassPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-neutral-900/70 shadow-xl backdrop-blur-md",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SafetyBadge({ level }: { level: SafetyLevel }) {
  const { tr } = useTranslator();
  if (level === "caution") {
    return <Chip tone="amber">{tr("badge.caution")}</Chip>;
  }
  if (level === "critical") {
    return <Chip tone="red">{tr("badge.critical")}</Chip>;
  }
  return <Chip tone="neutral">{tr("badge.standard")}</Chip>;
}

const STATUS_DOT: Record<ComponentStatus, string> = {
  done: "bg-emerald-400",
  partial: "bg-amber-400",
  untouched: "bg-white/40",
};

export function StatusDot({ status }: { status: ComponentStatus }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-1.5 w-1.5 rounded-full", STATUS_DOT[status])}
    />
  );
}

export function statusTone(status: ComponentStatus): ChipTone {
  if (status === "done") return "green";
  if (status === "partial") return "amber";
  return "neutral";
}

export function StatusChip({ status }: { status: ComponentStatus }) {
  const { tr } = useTranslator();
  const key =
    status === "done"
      ? "status.done"
      : status === "partial"
        ? "status.partial"
        : "status.untouched";
  return <Chip tone={statusTone(status)}>{tr(key)}</Chip>;
}

// ── Component chip (non-anchored quick-select) ──────────────────

export function ComponentChip({
  component,
  componentName,
  completedSteps,
  selected,
  onSelect,
}: {
  component: InspectionComponent;
  componentName: string;
  completedSteps: Record<string, boolean>;
  selected?: boolean;
  onSelect: () => void;
}) {
  const Icon = COMPONENT_ICONS[component.id] ?? DEFAULT_ICON;
  const status = componentStatus(completedSteps, component);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Inspect ${componentName}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-all",
        selected
          ? "border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.4)]"
          : "border-white/15 bg-neutral-950/70 text-white/80 hover:border-cyan-400/50 hover:text-cyan-200",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {componentName}
      <StatusDot status={status} />
    </button>
  );
}

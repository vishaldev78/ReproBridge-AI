"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Shared status badges
// Consistent command-center status vocabulary across all modules.
// ═══════════════════════════════════════════════════════════════

import { cn } from "@/lib/utils";
import type {
  EquipmentStatus,
  HealthClassification,
  IncidentSeverity,
  IncidentStatus,
  MaintenancePriority,
  MaintenanceStatus,
  RiskLevel,
} from "@/types";
import {
  EQUIPMENT_STATUS_LABELS,
  HEALTH_CLASSIFICATION_LABELS,
  INCIDENT_STATUS_LABELS,
  MAINTENANCE_PRIORITY_LABELS,
  MAINTENANCE_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  SEVERITY_LABELS,
} from "@/types";

type Tone = "green" | "amber" | "red" | "purple" | "slate" | "orange";

const TONE_CLASSES: Record<Tone, string> = {
  green: "bg-[#22C55E]/10 text-[#4ade80] border-[#22C55E]/30",
  amber: "bg-[#F59E0B]/10 text-[#fbbf24] border-[#F59E0B]/30",
  red: "bg-[#EF4444]/10 text-[#f87171] border-[#EF4444]/30",
  purple: "bg-[#A855F7]/10 text-[#c084fc] border-[#A855F7]/30",
  slate: "bg-slate-500/10 text-slate-300 border-slate-400/25",
  orange: "bg-[#F97316]/10 text-[#fb923c] border-[#F97316]/30",
};

const TONE_DOT: Record<Tone, string> = {
  green: "bg-[#22C55E]",
  amber: "bg-[#F59E0B]",
  red: "bg-[#EF4444]",
  purple: "bg-[#A855F7]",
  slate: "bg-slate-400",
  orange: "bg-[#F97316]",
};

const TONE_PULSE: Record<Tone, string> = {
  green: "shadow-[0_0_6px_rgba(34,197,94,0.7)]",
  amber: "shadow-[0_0_6px_rgba(245,158,11,0.7)]",
  red: "shadow-[0_0_8px_rgba(239,68,68,0.85)]",
  purple: "shadow-[0_0_6px_rgba(168,85,247,0.7)]",
  slate: "",
  orange: "shadow-[0_0_6px_rgba(249,115,22,0.7)]",
};

function BadgeShell({
  tone,
  label,
  dot = true,
  pulse = false,
  solid = false,
  className,
}: {
  tone: Tone;
  label: string;
  dot?: boolean;
  pulse?: boolean;
  solid?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        solid
          ? "border-transparent text-white"
          : TONE_CLASSES[tone],
        solid && TONE_DOT[tone],
        className
      )}
    >
      {dot && (
        <span
          aria-hidden
          className={cn("h-1.5 w-1.5 rounded-full", solid ? "bg-white/90" : TONE_DOT[tone], pulse && TONE_PULSE[tone])}
        />
      )}
      {label}
    </span>
  );
}

const EQUIPMENT_TONE: Record<EquipmentStatus, Tone> = {
  running: "green",
  warning: "amber",
  critical: "red",
  maintenance: "purple",
  offline: "slate",
};

export function EquipmentStatusBadge({
  status,
  className,
}: {
  status: EquipmentStatus;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={EQUIPMENT_TONE[status]}
      label={EQUIPMENT_STATUS_LABELS[status]}
      pulse={status === "critical" || status === "warning"}
      className={className}
    />
  );
}

const SEVERITY_TONE: Record<IncidentSeverity, Tone> = {
  low: "slate",
  medium: "amber",
  high: "orange",
  critical: "red",
};

export function SeverityBadge({
  severity,
  solid = false,
  className,
}: {
  severity: IncidentSeverity;
  solid?: boolean;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={SEVERITY_TONE[severity]}
      label={SEVERITY_LABELS[severity]}
      pulse={severity === "critical"}
      solid={solid}
      className={className}
    />
  );
}

const INCIDENT_STATUS_TONE: Record<IncidentStatus, Tone> = {
  open: "red",
  investigating: "amber",
  in_progress: "purple",
  resolved: "green",
};

export function IncidentStatusBadge({
  status,
  className,
}: {
  status: IncidentStatus;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={INCIDENT_STATUS_TONE[status]}
      label={INCIDENT_STATUS_LABELS[status]}
      dot={status !== "resolved"}
      className={className}
    />
  );
}

const PRIORITY_TONE: Record<MaintenancePriority, Tone> = {
  low: "slate",
  medium: "amber",
  high: "orange",
  critical: "red",
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: MaintenancePriority;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={PRIORITY_TONE[priority]}
      label={MAINTENANCE_PRIORITY_LABELS[priority]}
      className={className}
    />
  );
}

const MAINTENANCE_STATUS_TONE: Record<MaintenanceStatus, Tone> = {
  scheduled: "purple",
  in_progress: "amber",
  completed: "green",
  overdue: "red",
};

export function MaintenanceStatusBadge({
  status,
  pulse = false,
  className,
}: {
  status: MaintenanceStatus;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={MAINTENANCE_STATUS_TONE[status]}
      label={MAINTENANCE_STATUS_LABELS[status]}
      pulse={pulse || status === "overdue"}
      className={className}
    />
  );
}

const RISK_TONE: Record<RiskLevel, Tone> = {
  low: "green",
  medium: "amber",
  high: "orange",
  critical: "red",
};

export function RiskLevelBadge({
  level,
  solid = false,
  className,
}: {
  level: RiskLevel;
  solid?: boolean;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={RISK_TONE[level]}
      label={RISK_LEVEL_LABELS[level]}
      pulse={level === "critical"}
      solid={solid}
      className={className}
    />
  );
}

const HEALTH_TONE: Record<HealthClassification, Tone> = {
  healthy: "green",
  attention: "amber",
  at_risk: "orange",
  critical: "red",
};

export function HealthClassBadge({
  classification,
  className,
}: {
  classification: HealthClassification;
  className?: string;
}) {
  return (
    <BadgeShell
      tone={HEALTH_TONE[classification]}
      label={HEALTH_CLASSIFICATION_LABELS[classification]}
      className={className}
    />
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Health score indicator
// Radial gauge with classification color + optional breakdown.
// ═══════════════════════════════════════════════════════════════

import { cn } from "@/lib/utils";
import type { HealthResult } from "@/types";
import { HEALTH_CLASSIFICATION_LABELS } from "@/types";
import { HealthClassBadge } from "./badges";

const CLASS_COLOR: Record<HealthResult["classification"], string> = {
  healthy: "#22C55E",
  attention: "#F59E0B",
  at_risk: "#F97316",
  critical: "#EF4444",
};

export function HealthScoreIndicator({
  health,
  size = 92,
  showBadge = true,
  className,
}: {
  health: HealthResult;
  size?: number;
  showBadge?: boolean;
  className?: string;
}) {
  const stroke = Math.max(6, Math.round(size / 14));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (health.score / 100) * c;
  const color = CLASS_COLOR[health.classification];

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(148,163,184,0.15)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            style={{
              transition: "stroke-dashoffset 600ms ease, stroke 300ms ease",
              filter: `drop-shadow(0 0 5px ${color}66)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono font-semibold tabular-nums leading-none"
            style={{ color, fontSize: Math.round(size / 3.4) }}
          >
            {health.score}
          </span>
          <span className="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
            / 100
          </span>
        </div>
      </div>
      {showBadge && <HealthClassBadge classification={health.classification} />}
    </div>
  );
}

export function HealthScoreBar({
  health,
  className,
}: {
  health: HealthResult;
  className?: string;
}) {
  const color = CLASS_COLOR[health.classification];
  return (
    <div className={cn("flex items-center gap-2 min-w-[120px]", className)}>
      <div className="h-1.5 flex-1 rounded-full bg-slate-500/15 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${health.score}%`,
            background: color,
            boxShadow: `0 0 6px ${color}55`,
            transition: "width 500ms ease",
          }}
        />
      </div>
      <span
        className="font-mono text-xs font-semibold tabular-nums w-7 text-right"
        style={{ color }}
      >
        {health.score}
      </span>
    </div>
  );
}

export function HealthBreakdown({
  health,
  className,
}: {
  health: HealthResult;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {health.deductions.length === 0 ? (
        <p className="text-sm text-[#4ade80] flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" aria-hidden />
          No deductions — all monitored indicators are nominal.
        </p>
      ) : (
        health.deductions.map((d, idx) => (
          <div
            key={idx}
            className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-[#1c1c28]/60 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{d.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{d.description}</p>
            </div>
            <span className="font-mono text-sm font-semibold text-[#f87171] tabular-nums shrink-0">
              {d.points}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

export { CLASS_COLOR as HEALTH_CLASS_COLORS, HEALTH_CLASSIFICATION_LABELS };

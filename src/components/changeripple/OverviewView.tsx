"use client";

import {
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Layers,
  Network,
  Radar,
} from "lucide-react";
import type { DashboardMetrics, TrendPoint } from "@changeripple-core/types";
import { cn } from "@/lib/utils";
import { ActivityFeed } from "./ActivityFeed";
import { StatusPill } from "./primitives";
import { TrendChart } from "./TrendChart";

interface MetricCardProps {
  label: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  highlighted?: boolean;
}

function MetricCard({
  label,
  value,
  subtitle,
  icon,
  highlighted = false,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-[#101828] p-4",
        highlighted ? "border-blue-500/30" : "border-white/[0.06]",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-100">
            {value.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-slate-500">{subtitle}</p>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
            highlighted
              ? "bg-blue-500/15 text-blue-300"
              : "bg-white/[0.04] text-slate-400",
          )}
        >
          {icon}
        </span>
      </div>
    </div>
  );
}

export function OverviewView({ metrics }: { metrics: DashboardMetrics }) {
  const { totals } = metrics;
  const generated = new Date(metrics.generatedAt);
  const generatedLabel = `${generated.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })} · ${generated.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Command Center
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Live snapshot of supplier changes and the projects they ripple into.
            Every number below is computed from stored records.
          </p>
        </div>
        <p className="text-[11px] text-slate-600">
          Metrics generated {generatedLabel}
        </p>
      </div>

      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 gap-4 lg:grid-cols-3"
      >
        <MetricCard
          label="Total changes"
          value={totals.changes}
          subtitle="All suppliers and components"
          icon={<Layers className="h-4 w-4" />}
        />
        <MetricCard
          label="Analyzed changes"
          value={totals.analyzed}
          subtitle="Latest completed analysis run per change"
          icon={<Radar className="h-4 w-4" />}
        />
        <MetricCard
          label="High priority"
          value={totals.highPriority}
          subtitle="Latest analysis rated HIGH"
          icon={<AlertTriangle className="h-4 w-4" />}
          highlighted
        />
        <MetricCard
          label="Pending reviews"
          value={totals.pendingReviews}
          subtitle="Changes in status IN_REVIEW"
          icon={<Clock className="h-4 w-4" />}
        />
        <MetricCard
          label="Impacted projects"
          value={totals.impactedProjects}
          subtitle="Distinct projects in stored impact nodes"
          icon={<Network className="h-4 w-4" />}
        />
        <MetricCard
          label="Actions pending approval"
          value={totals.actionsPendingApproval}
          subtitle="PROPOSED recommendations awaiting a human"
          icon={<ClipboardCheck className="h-4 w-4" />}
          highlighted
        />
      </section>

      <section
        aria-label="Creation trend and status breakdown"
        className="grid gap-4 lg:grid-cols-3"
      >
        <div
          className={cn(
            "rounded-xl border border-white/[0.06] bg-[#101828] p-4",
            "lg:col-span-2",
          )}
        >
          <h3 className="text-sm font-medium text-slate-200">Creation trend</h3>
          <p className="text-xs text-slate-500">
            Changes created per week (last 8 weeks), computed from stored
            records.
          </p>
          <div className="mt-3">
            <TrendChart trends={metrics.trends as TrendPoint[]} />
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#101828] p-4">
          <h3 className="text-sm font-medium text-slate-200">
            Status breakdown
          </h3>
          <p className="text-xs text-slate-500">
            Current status of all tracked changes.
          </p>
          <ul className="mt-3 space-y-2">
            {metrics.statusBreakdown.map((item) => (
              <li
                key={item.status}
                className="flex items-center justify-between rounded-md border border-white/[0.06] bg-[#0D1526] px-3 py-2"
              >
                <StatusPill status={item.status} />
                <span className="text-sm tabular-nums text-slate-300">
                  {item.count.toLocaleString("en-US")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-label="Recent activity"
        className="rounded-xl border border-white/[0.06] bg-[#101828]"
      >
        <div className="border-b border-white/[0.06] px-4 py-3">
          <h3 className="text-sm font-medium text-slate-200">Recent activity</h3>
          <p className="text-xs text-slate-500">
            Audit trail of what happened and when — writes and system actions.
          </p>
        </div>
        <ActivityFeed entries={metrics.recentActivity} />
      </section>
    </div>
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Command Dashboard (Factory Health Overview)
// Fleet-level situational awareness: health index banner, quick
// actions, status statistics, incident/maintenance analytics,
// trend charts, critical risk alerts and live activity feed.
// ═══════════════════════════════════════════════════════════════

import { useMemo } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Gauge,
  OctagonAlert,
  PowerOff,
  Radar,
  Search,
  Siren,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import type {
  ActivityType,
  Equipment,
  EquipmentStatus,
  HealthResult,
  NamedValue,
  RiskAssessment,
} from "@/types";
import type { ViewKey } from "@/types/views";
import { useAnalytics, useApp } from "@/context/AppContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  StatCard,
} from "@/components/nightwatch/shared/primitives";
import { RiskLevelBadge } from "@/components/nightwatch/shared/badges";

// ─── Palette & chart constants ─────────────────────────────────

const HEALTH_COLORS: Record<string, string> = {
  healthy: "#22C55E",
  attention: "#F59E0B",
  at_risk: "#F97316",
  critical: "#EF4444",
};

const MAINTENANCE_COLORS: Record<string, string> = {
  scheduled: "#A855F7",
  in_progress: "#F59E0B",
  completed: "#22C55E",
  overdue: "#EF4444",
};

const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: "#20202d",
  border: "1px solid rgba(168,85,247,0.35)",
  borderRadius: 8,
  fontSize: 12,
  color: "#f8fafc",
} as const;

const TOOLTIP_ITEM_STYLE = { color: "#f8fafc" } as const;
const TOOLTIP_LABEL_STYLE = { color: "#94a3b8" } as const;

function scoreColor(score: number): string {
  if (score >= 85) return "#22C55E";
  if (score >= 70) return "#F59E0B";
  if (score >= 40) return "#F97316";
  return "#EF4444";
}

// ─── Quick actions ─────────────────────────────────────────────

const QUICK_ACTIONS: { label: string; icon: LucideIcon; view: ViewKey }[] = [
  { label: "Report Incident", icon: AlertTriangle, view: "incidents" },
  { label: "Schedule Maintenance", icon: Wrench, view: "maintenance" },
  { label: "Generate Handover", icon: ArrowLeftRight, view: "handover" },
  { label: "Add Equipment", icon: Cpu, view: "equipment" },
];

// ─── Local presentation helpers ────────────────────────────────

type MiniTone = "default" | "green" | "amber" | "red" | "purple" | "orange";

const MINI_TONE: Record<MiniTone, string> = {
  default: "text-foreground",
  green: "text-[#4ade80]",
  amber: "text-[#fbbf24]",
  red: "text-[#f87171]",
  purple: "text-[#c084fc]",
  orange: "text-[#fb923c]",
};

function CardHeaderRow({ title }: { title: string }) {
  return (
    <h3 className="pb-3 text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
      {title}
    </h3>
  );
}

function MiniStat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: MiniTone;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border/50 bg-[#14141f] p-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-mono text-xl font-semibold leading-none tabular-nums ${MINI_TONE[tone]}`}
        >
          {value}
        </span>
        <Icon className={`h-4 w-4 shrink-0 ${MINI_TONE[tone]}`} aria-hidden />
      </div>
      <p className="mt-1.5 truncate text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function BannerChip({
  icon: Icon,
  value,
  label,
  className,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
  className: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border/60 bg-[#14141f] px-3 py-2">
      <Icon className={`h-4 w-4 shrink-0 ${className}`} aria-hidden />
      <span className="font-mono text-lg font-semibold leading-none tabular-nums text-foreground">
        {value}
      </span>
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function DonutLegend({
  entries,
  colorMap,
}: {
  entries: NamedValue[];
  colorMap: Record<string, string>;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
      {entries.map((entry) => {
        const color = colorMap[entry.key ?? ""] ?? "#A855F7";
        return (
          <div
            key={entry.key ?? entry.name}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs text-muted-foreground">{entry.name}</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
              {entry.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function activityVisual(
  type: ActivityType,
  message: string
): { icon: LucideIcon; tone: string } {
  switch (type) {
    case "equipment_registered":
      return { icon: Cpu, tone: "text-[#A855F7]" };
    case "incident_created": {
      const upper = message.toUpperCase();
      if (upper.includes("CRITICAL"))
        return { icon: AlertTriangle, tone: "text-[#EF4444]" };
      if (upper.includes("HIGH"))
        return { icon: AlertTriangle, tone: "text-[#F97316]" };
      return { icon: AlertTriangle, tone: "text-[#F59E0B]" };
    }
    case "incident_resolved":
      return { icon: CheckCircle2, tone: "text-[#22C55E]" };
    case "maintenance_scheduled":
      return { icon: CalendarPlus, tone: "text-[#A855F7]" };
    case "maintenance_completed":
      return { icon: Wrench, tone: "text-[#22C55E]" };
    case "risk_alert_generated":
      return { icon: Radar, tone: "text-[#F97316]" };
    case "handover_generated":
      return { icon: ArrowLeftRight, tone: "text-[#A855F7]" };
    default:
      return { icon: Activity, tone: "text-slate-400" };
  }
}

function relativeTime(iso: string): string {
  try {
    const date = parseISO(iso);
    if (Number.isNaN(date.getTime())) return "unknown";
    return `${formatDistanceToNowStrict(date)} ago`;
  } catch {
    return "unknown";
  }
}

function fullTimestamp(iso: string): string {
  try {
    const date = parseISO(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return format(date, "MMM d, yyyy — HH:mm");
  } catch {
    return iso;
  }
}

// ═══════════════════════════════════════════════════════════════
// DashboardView
// ═══════════════════════════════════════════════════════════════

export function DashboardView({ onNavigate }: { onNavigate: (v: ViewKey) => void }) {
  const {
    filteredEquipment,
    incidents,
    maintenance,
    activities,
    selectedLocation,
    matchesLocation,
    healthById,
    riskById,
    effectiveStatus,
  } = useApp();
  const analytics = useAnalytics();

  // ─── Derived fleet intelligence ────────────────────────────────

  const healthScores = useMemo(
    () =>
      filteredEquipment
        .map((unit) => healthById(unit.id))
        .filter((h): h is HealthResult => h !== undefined),
    [filteredEquipment, healthById]
  );

  const avgHealth =
    healthScores.length > 0
      ? Math.round(
          healthScores.reduce((sum, h) => sum + h.score, 0) / healthScores.length
        )
      : null;

  const activeZones = useMemo(
    () => new Set(filteredEquipment.map((e) => e.location)).size,
    [filteredEquipment]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<EquipmentStatus, number> = {
      running: 0,
      warning: 0,
      critical: 0,
      maintenance: 0,
      offline: 0,
    };
    for (const unit of filteredEquipment) counts[unit.operationalStatus] += 1;
    return counts;
  }, [filteredEquipment]);

  const scopedIncidents = useMemo(
    () => incidents.filter((i) => matchesLocation(i.equipmentId)),
    [incidents, matchesLocation]
  );

  const scopedMaintenance = useMemo(
    () => maintenance.filter((m) => matchesLocation(m.equipmentId)),
    [maintenance, matchesLocation]
  );

  const incidentStats = useMemo(() => {
    let open = 0;
    let criticalOpen = 0;
    let investigating = 0;
    let resolved = 0;
    for (const incident of scopedIncidents) {
      if (incident.status === "open") {
        open += 1;
        if (incident.severity === "critical") criticalOpen += 1;
      } else if (incident.status === "investigating") {
        investigating += 1;
      } else if (incident.status === "resolved") {
        resolved += 1;
      }
    }
    return { open, criticalOpen, investigating, resolved };
  }, [scopedIncidents]);

  const maintenanceStats = useMemo(() => {
    let scheduled = 0;
    let inProgress = 0;
    let completed = 0;
    let overdue = 0;
    for (const task of scopedMaintenance) {
      const status = effectiveStatus(task);
      if (status === "scheduled") scheduled += 1;
      else if (status === "in_progress") inProgress += 1;
      else if (status === "completed") completed += 1;
      else overdue += 1;
    }
    return { scheduled, inProgress, completed, overdue };
  }, [scopedMaintenance, effectiveStatus]);

  const highCriticalRiskCount = useMemo(
    () =>
      filteredEquipment.filter((unit) => {
        const risk = riskById(unit.id);
        return (
          risk !== undefined &&
          (risk.riskLevel === "high" || risk.riskLevel === "critical")
        );
      }).length,
    [filteredEquipment, riskById]
  );

  const riskAlerts = useMemo(() => {
    return filteredEquipment
      .map((unit) => ({ unit, risk: riskById(unit.id) }))
      .filter((row): row is { unit: Equipment; risk: RiskAssessment } => {
        const risk = row.risk;
        return (
          risk !== undefined &&
          (risk.riskLevel === "critical" || risk.riskLevel === "high")
        );
      })
      .sort((a, b) => b.risk.riskScore - a.risk.riskScore)
      .slice(0, 6);
  }, [filteredEquipment, riskById]);

  const visibleActivities = useMemo(() => {
    if (selectedLocation === "all") return activities.slice(0, 12);
    return activities
      .filter(
        (a) =>
          a.entityType === "system" ||
          a.type.startsWith("handover") ||
          a.type.startsWith("risk") ||
          (a.entityType === "equipment" && matchesLocation(a.entityId))
      )
      .slice(0, 12);
  }, [activities, selectedLocation, matchesLocation]);

  const healthTotal = analytics.healthDistribution.reduce(
    (sum, d) => sum + d.value,
    0
  );
  const maintenanceTotal = analytics.maintenanceStatusDistribution.reduce(
    (sum, d) => sum + d.value,
    0
  );

  // ─── Render ────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* 1. Fleet Health Overview banner */}
      <Card className="nw-card-glow border-border/60 py-0">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <span
                  className={`font-mono text-4xl font-bold leading-none tabular-nums ${
                    avgHealth !== null ? "" : "text-muted-foreground"
                  }`}
                  style={avgHealth !== null ? { color: scoreColor(avgHealth) } : undefined}
                >
                  {avgHealth !== null ? avgHealth : "—"}
                </span>
                <div className="min-w-0">
                  <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Fleet Health Index
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {filteredEquipment.length} units monitored · {activeZones}{" "}
                    active zones
                  </p>
                </div>
              </div>
              <div
                className="mt-4 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[#20202d]"
                role="progressbar"
                aria-label="Average fleet health score"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={avgHealth ?? undefined}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={
                    avgHealth !== null
                      ? {
                          width: `${avgHealth}%`,
                          backgroundColor: scoreColor(avgHealth),
                          boxShadow: `0 0 12px ${scoreColor(avgHealth)}66`,
                        }
                      : { width: "0%" }
                  }
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <BannerChip
                icon={Siren}
                value={incidentStats.open}
                label="Open Incidents"
                className="text-[#EF4444]"
              />
              <BannerChip
                icon={Wrench}
                value={maintenanceStats.overdue}
                label="Overdue Maint."
                className="text-[#F59E0B]"
              />
              <BannerChip
                icon={Radar}
                value={highCriticalRiskCount}
                label="High/Critical Risk"
                className="text-[#F97316]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Quick actions */}
      <section
        aria-label="Quick actions"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action.view}
            type="button"
            variant="outline"
            onClick={() => onNavigate(action.view)}
            className="h-11 w-full justify-start gap-2 rounded-lg border-border/60 bg-[#171722] px-3 text-sm text-foreground hover:border-[#A855F7]/40 hover:bg-[#1d1d2a] hover:text-[#c084fc]"
          >
            <action.icon className="h-4 w-4 text-[#A855F7]" aria-hidden />
            <span className="truncate">{action.label}</span>
          </Button>
        ))}
      </section>

      {/* 3. Equipment statistics grid */}
      <section
        aria-label="Equipment status statistics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
      >
        <StatCard
          label="Total Equipment"
          value={filteredEquipment.length}
          icon={Cpu}
          sub={filteredEquipment.length > 0 ? "across all categories" : "no data"}
          onClick={() => onNavigate("equipment")}
        />
        <StatCard
          label="Operational"
          value={statusCounts.running}
          icon={Activity}
          tone="green"
          onClick={() => onNavigate("equipment")}
        />
        <StatCard
          label="Requires Attention"
          value={statusCounts.warning}
          icon={AlertCircle}
          tone="amber"
          onClick={() => onNavigate("equipment")}
        />
        <StatCard
          label="Critical"
          value={statusCounts.critical}
          icon={OctagonAlert}
          tone="red"
        />
        <StatCard
          label="Under Maintenance"
          value={statusCounts.maintenance}
          icon={Wrench}
          tone="purple"
        />
        <StatCard
          label="Offline"
          value={statusCounts.offline}
          icon={PowerOff}
        />
      </section>

      {/* 4. Incident + Maintenance statistics */}
      <section
        aria-label="Incident and maintenance statistics"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
                INCIDENT STATISTICS
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("incidents")}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-[#c084fc]"
                aria-label="Manage incidents"
              >
                Manage →
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <MiniStat
                label="Total Incidents"
                value={scopedIncidents.length}
                icon={Siren}
                tone="default"
              />
              <MiniStat
                label="Open"
                value={incidentStats.open}
                icon={AlertCircle}
                tone="red"
              />
              <MiniStat
                label="Critical Open"
                value={incidentStats.criticalOpen}
                icon={OctagonAlert}
                tone="red"
              />
              <MiniStat
                label="Investigating"
                value={incidentStats.investigating}
                icon={Search}
                tone="amber"
              />
              <MiniStat
                label="Resolved"
                value={incidentStats.resolved}
                icon={CheckCircle2}
                tone="green"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
                MAINTENANCE STATISTICS
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("maintenance")}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-[#c084fc]"
                aria-label="Manage maintenance"
              >
                Manage →
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <MiniStat
                label="Total Tasks"
                value={scopedMaintenance.length}
                icon={Wrench}
                tone="default"
              />
              <MiniStat
                label="Scheduled"
                value={maintenanceStats.scheduled}
                icon={CalendarPlus}
                tone="purple"
              />
              <MiniStat
                label="In Progress"
                value={maintenanceStats.inProgress}
                icon={Activity}
                tone="amber"
              />
              <MiniStat
                label="Completed"
                value={maintenanceStats.completed}
                icon={CheckCircle2}
                tone="green"
              />
              <MiniStat
                label="Overdue"
                value={maintenanceStats.overdue}
                icon={OctagonAlert}
                tone="red"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 5. Charts row */}
      <section
        aria-label="Operational charts"
        className="grid grid-cols-1 gap-4 xl:grid-cols-3"
      >
        {/* Health distribution donut */}
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <CardHeaderRow title="EQUIPMENT HEALTH DISTRIBUTION" />
            {healthTotal === 0 ? (
              <EmptyState
                icon={Gauge}
                title="No equipment data"
                description="Register equipment to see the fleet health distribution."
                className="py-8"
              />
            ) : (
              <>
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.healthDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={85}
                        stroke="#171722"
                        strokeWidth={2}
                      >
                        {analytics.healthDistribution.map((entry) => (
                          <Cell
                            key={entry.key ?? entry.name}
                            fill={HEALTH_COLORS[entry.key ?? ""] ?? "#A855F7"}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_CONTENT_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <DonutLegend
                  entries={analytics.healthDistribution}
                  colorMap={HEALTH_COLORS}
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* Incident trend */}
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <CardHeaderRow title="INCIDENT TREND — LAST 14 DAYS" />
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={analytics.incidentTrend}
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(148,163,184,0.08)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#94a3b8", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: "#94a3b8", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={28}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_CONTENT_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                  />
                  <Area
                    dataKey="total"
                    name="Total"
                    type="monotone"
                    stroke="#A855F7"
                    fill="#A855F7"
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                  <Area
                    dataKey="critical"
                    name="Critical + High"
                    type="monotone"
                    stroke="#EF4444"
                    fill="#EF4444"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance status donut */}
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <CardHeaderRow title="MAINTENANCE STATUS" />
            {maintenanceTotal === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No maintenance tasks"
                description="Schedule maintenance tasks to see the status breakdown."
                className="py-8"
              />
            ) : (
              <>
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.maintenanceStatusDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={85}
                        stroke="#171722"
                        strokeWidth={2}
                      >
                        {analytics.maintenanceStatusDistribution.map((entry) => (
                          <Cell
                            key={entry.key ?? entry.name}
                            fill={
                              MAINTENANCE_COLORS[entry.key ?? ""] ?? "#A855F7"
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_CONTENT_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <DonutLegend
                  entries={analytics.maintenanceStatusDistribution}
                  colorMap={MAINTENANCE_COLORS}
                />
              </>
            )}
          </CardContent>
        </Card>
      </section>

      {/* 6. Bottom row: risk alerts + activity */}
      <section
        aria-label="Risk alerts and recent activity"
        className="grid grid-cols-1 gap-4 xl:grid-cols-2"
      >
        {/* Critical risk alerts */}
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 pb-3">
              <Radar className="h-4 w-4 shrink-0 text-[#F97316]" aria-hidden />
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
                CRITICAL RISK ALERTS
              </h3>
            </div>
            {riskAlerts.length === 0 ? (
              <div className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[#22C55E]/25 bg-[#22C55E]/5 px-3 py-2.5">
                <span
                  aria-hidden
                  className="h-2 w-2 shrink-0 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.8)]"
                />
                <p className="text-sm text-[#4ade80]">
                  No high-risk equipment detected — operation nominal.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {riskAlerts.map(({ unit, risk }) => (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => onNavigate("intelligence")}
                    aria-label={`${unit.name} — ${risk.riskLevel} risk, score ${risk.riskScore}. Open risk intelligence.`}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/50 bg-[#14141f] px-3 py-2.5 text-left transition-colors hover:border-[#A855F7]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]/40"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="shrink-0 pt-0.5">
                        <RiskLevelBadge level={risk.riskLevel} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {unit.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {unit.location}
                        </p>
                        {risk.reasons.length > 0 && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {risk.reasons[0]}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 self-center">
                      <span
                        className="font-mono text-lg font-semibold tabular-nums"
                        style={{
                          color:
                            risk.riskLevel === "critical"
                              ? "#EF4444"
                              : "#F97316",
                        }}
                      >
                        {risk.riskScore}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => onNavigate("intelligence")}
                className="inline-flex min-h-[44px] items-center rounded-lg px-1 text-xs font-medium text-[#c084fc] transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]/40"
              >
                Open Risk Intelligence →
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="nw-card-glow border-border/60 py-0">
          <CardContent className="p-4">
            <CardHeaderRow title="RECENT OPERATIONAL ACTIVITY" />
            {visibleActivities.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity recorded yet"
                className="py-8"
              />
            ) : (
              <ul
                aria-label="Recent operational activity"
                className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1"
              >
                {visibleActivities.map((entry) => {
                  const visual = activityVisual(entry.type, entry.message);
                  const Icon = visual.icon;
                  return (
                    <li key={entry.id} className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border/50 bg-[#14141f]">
                        <Icon
                          className={`h-3.5 w-3.5 ${visual.tone}`}
                          aria-hidden
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs leading-snug text-foreground">
                          {entry.message}
                        </p>
                        <p
                          className="mt-0.5 text-[10px] text-muted-foreground"
                          title={fullTimestamp(entry.createdAt)}
                        >
                          {relativeTime(entry.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

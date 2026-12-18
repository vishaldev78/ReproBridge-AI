"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Operational Analytics View
// Every chart is derived from actual stored records. Cards with
// all-zero datasets render an explicit empty state instead of a
// chart, so nothing fabricated is ever displayed.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { subDays } from "date-fns";
import {
  AlarmClockOff,
  AlertTriangle,
  BarChart3,
  CircleAlert,
  ClipboardList,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAnalytics, useApp } from "@/context/AppContext";
import type { NamedValue } from "@/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RiskLevelBadge } from "@/components/nightwatch/shared/badges";
import { HealthScoreBar } from "@/components/nightwatch/shared/HealthScoreIndicator";
import {
  EmptyState,
  StatCard,
} from "@/components/nightwatch/shared/primitives";

// ─── Theme constants ─────────────────────────────────────────────

const HEALTH_COLORS: Record<string, string> = {
  healthy: "#22C55E",
  attention: "#F59E0B",
  at_risk: "#F97316",
  critical: "#EF4444",
};

const SEVERITY_COLORS: Record<string, string> = {
  low: "#64748b",
  medium: "#F59E0B",
  high: "#F97316",
  critical: "#EF4444",
};

const MAINTENANCE_STATUS_COLORS: Record<string, string> = {
  scheduled: "#A855F7",
  in_progress: "#F59E0B",
  completed: "#22C55E",
  overdue: "#EF4444",
};

const MAINTENANCE_TYPE_COLORS: Record<string, string> = {
  preventive: "#A855F7",
  corrective: "#F59E0B",
  inspection: "#22C55E",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#20202d",
  border: "1px solid rgba(168,85,247,0.35)",
  borderRadius: 8,
  fontSize: 12,
  color: "#f8fafc",
} as const;

const TOOLTIP_ITEM_STYLE = { color: "#f8fafc" } as const;
const TOOLTIP_LABEL_STYLE = { color: "#94a3b8" } as const;

const AXIS_TICK = { fill: "#94a3b8", fontSize: 10 } as const;

const RANGE_LABELS: Record<string, string> = {
  "7": "Last 7 days",
  "30": "Last 30 days",
  "90": "Last 90 days",
  all: "All time",
};

function allZero(rows: NamedValue[]): boolean {
  return rows.every((row) => row.value === 0);
}

// ─── Local building blocks ───────────────────────────────────────

function ChartCard({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "nw-card-glow gap-0 border-border/60 bg-[#171722] p-4",
        className
      )}
    >
      <h3 className="text-xs font-semibold uppercase tracking-widest text-[#c084fc]">
        {title}
      </h3>
      {children}
    </Card>
  );
}

function ChartEmpty({ icon }: { icon: typeof BarChart3 }) {
  return (
    <EmptyState
      icon={icon}
      title="No data for this period"
      description="Nothing was recorded in the selected time window."
      className="mt-3 py-8"
    />
  );
}

function LegendChip({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: color }}
        aria-hidden
      />
      {label}
    </span>
  );
}

function DonutChart({
  data,
  colors,
  ariaLabel,
}: {
  data: NamedValue[];
  colors: Record<string, string>;
  ariaLabel: string;
}) {
  return (
    <div className="mt-2 h-[240px] w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={55}
            outerRadius={85}
            stroke="#171722"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell
                key={entry.key ?? entry.name}
                fill={colors[entry.key ?? ""] ?? "#94A3B8"}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function DonutLegend({
  data,
  colors,
}: {
  data: NamedValue[];
  colors: Record<string, string>;
}) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
      {data.map((entry) => (
        <span
          key={entry.key ?? entry.name}
          className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: colors[entry.key ?? ""] ?? "#94A3B8" }}
            aria-hidden
          />
          {entry.name}
          <span className="font-mono tabular-nums text-foreground/80">
            {entry.value}
          </span>
        </span>
      ))}
    </div>
  );
}

// ─── View ─────────────────────────────────────────────────────────

export function AnalyticsView() {
  const [range, setRange] = useState("7");
  const { healthById } = useApp();

  const { since, trendDays } = useMemo(() => {
    if (range === "all") return { since: null, trendDays: 30 };
    const days = Number(range);
    return { since: subDays(new Date(), days), trendDays: days };
  }, [range]);

  const analytics = useAnalytics(since, trendDays);

  const healthEmpty = allZero(analytics.healthDistribution);
  const severityEmpty = allZero(analytics.severityDistribution);
  const trendEmpty = analytics.incidentTrend.every(
    (point) => point.total === 0 && point.critical === 0
  );
  const categoryEmpty = analytics.categoryDistribution.length === 0;
  const maintStatusEmpty = allZero(analytics.maintenanceStatusDistribution);
  const maintTypeEmpty = allZero(analytics.maintenanceTypeDistribution);
  const maintTotal = analytics.maintenanceStatusDistribution.reduce(
    (acc, status) => acc + status.value,
    0
  );
  const maintCompleted =
    analytics.maintenanceStatusDistribution.find((s) => s.key === "completed")
      ?.value ?? 0;
  const maintLoadEmpty = analytics.maintenanceByEquipment.length === 0;
  const manyEquipmentBars = analytics.maintenanceByEquipment.length > 6;

  const rate = analytics.maintenanceCompletionRate;
  const rateColor = rate >= 75 ? "#22C55E" : rate >= 40 ? "#F59E0B" : "#EF4444";
  const rateIndicatorClass =
    rate >= 75
      ? "[&>[data-slot=progress-indicator]]:bg-[#22C55E]"
      : rate >= 40
        ? "[&>[data-slot=progress-indicator]]:bg-[#F59E0B]"
        : "[&>[data-slot=progress-indicator]]:bg-[#EF4444]";

  return (
    <div className="space-y-5">
      {/* ─── Controls row ─────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Period
          </span>
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger
              className="w-[170px] border-border/60 bg-[#171722]"
              aria-label="Select analytics date range"
            >
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent className="border-border/60 bg-[#20202d]">
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Derived from stored records for the currently selected factory
          location.
        </p>
      </div>

      {/* ─── Totals strip ─────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Incidents"
          value={analytics.totals.incidents}
          icon={AlertTriangle}
          sub={RANGE_LABELS[range] ?? ""}
        />
        <StatCard
          label="Open Incidents"
          value={analytics.totals.openIncidents}
          icon={CircleAlert}
          tone="red"
          sub="Not yet resolved"
        />
        <StatCard
          label="Maintenance Tasks"
          value={analytics.totals.maintenance}
          icon={ClipboardList}
          sub="In selected period"
        />
        <StatCard
          label="Overdue"
          value={analytics.totals.overdueMaintenance}
          icon={AlarmClockOff}
          tone="red"
          sub="Past due date"
        />
      </div>

      {/* ─── Row A: health + severity donuts ──────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Equipment Health Distribution">
          {healthEmpty ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <>
              <DonutChart
                data={analytics.healthDistribution}
                colors={HEALTH_COLORS}
                ariaLabel="Equipment health distribution donut chart"
              />
              <DonutLegend
                data={analytics.healthDistribution}
                colors={HEALTH_COLORS}
              />
            </>
          )}
        </ChartCard>

        <ChartCard title="Incidents by Severity">
          {severityEmpty ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <>
              <DonutChart
                data={analytics.severityDistribution}
                colors={SEVERITY_COLORS}
                ariaLabel="Incident severity distribution donut chart"
              />
              <DonutLegend
                data={analytics.severityDistribution}
                colors={SEVERITY_COLORS}
              />
            </>
          )}
        </ChartCard>
      </div>

      {/* ─── Row B: incident trend + categories ───────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Incident Trend">
          {trendEmpty ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <>
              <div className="mt-2 h-[240px] w-full" role="img" aria-label="Incident trend area chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics.incidentTrend}
                    margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(148,163,184,0.08)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      allowDecimals={false}
                      width={30}
                      tick={AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={TOOLTIP_ITEM_STYLE}
                      labelStyle={TOOLTIP_LABEL_STYLE}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#A855F7"
                      fill="#A855F7"
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="critical"
                      name="Critical / High"
                      stroke="#EF4444"
                      fill="#EF4444"
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-4">
                <LegendChip color="#A855F7" label="Total incidents" />
                <LegendChip color="#EF4444" label="Critical / high" />
              </div>
            </>
          )}
        </ChartCard>

        <ChartCard title="Incidents by Category">
          {categoryEmpty ? (
            <EmptyState
              icon={BarChart3}
              title="No incidents in this period"
              description="No incidents were recorded for the selected time window."
              className="mt-3 py-8"
            />
          ) : (
            <div className="mt-2 h-[240px] w-full" role="img" aria-label="Incidents by category bar chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.categoryDistribution}
                  layout="vertical"
                  margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
                >
                  <CartesianGrid
                    stroke="rgba(148,163,184,0.08)"
                    vertical={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                  />
                  <Bar
                    dataKey="value"
                    name="Incidents"
                    fill="#A855F7"
                    radius={[0, 4, 4, 0]}
                    barSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ─── Row C: maintenance status / type / completion ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Maintenance Status">
          {maintStatusEmpty ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <>
              <DonutChart
                data={analytics.maintenanceStatusDistribution}
                colors={MAINTENANCE_STATUS_COLORS}
                ariaLabel="Maintenance status distribution donut chart"
              />
              <DonutLegend
                data={analytics.maintenanceStatusDistribution}
                colors={MAINTENANCE_STATUS_COLORS}
              />
            </>
          )}
        </ChartCard>

        <ChartCard title="Preventive vs Corrective">
          {maintTypeEmpty ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <div className="mt-2 h-[240px] w-full" role="img" aria-label="Maintenance type bar chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.maintenanceTypeDistribution}
                  margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(148,163,184,0.08)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    width={30}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                  />
                  <Bar dataKey="value" name="Tasks" radius={[4, 4, 0, 0]} barSize={36}>
                    {analytics.maintenanceTypeDistribution.map((entry) => (
                      <Cell
                        key={entry.key ?? entry.name}
                        fill={
                          MAINTENANCE_TYPE_COLORS[entry.key ?? ""] ?? "#A855F7"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Completion Rate">
          {maintTotal === 0 ? (
            <ChartEmpty icon={BarChart3} />
          ) : (
            <div className="flex h-[240px] flex-col items-center justify-center gap-5">
              <p
                className="font-mono text-4xl font-semibold tabular-nums"
                style={{ color: rateColor }}
                aria-label={`Maintenance completion rate ${rate} percent`}
              >
                {rate}%
              </p>
              <Progress
                value={rate}
                aria-label="Maintenance completion rate"
                className={cn(
                  "h-2 w-full max-w-[220px] bg-slate-500/15",
                  rateIndicatorClass
                )}
              />
              <p className="text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{maintCompleted}</span>{" "}
                of <span className="font-mono tabular-nums">{maintTotal}</span>{" "}
                tasks completed
              </p>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ─── Row D: maintenance load by equipment ─────────── */}
      <ChartCard title="Maintenance Load by Equipment">
        {maintLoadEmpty ? (
          <ChartEmpty icon={BarChart3} />
        ) : (
          <div className="mt-2 h-[240px] w-full" role="img" aria-label="Maintenance load by equipment stacked bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.maintenanceByEquipment}
                margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  height={manyEquipmentBars ? 58 : 40}
                  angle={manyEquipmentBars ? -20 : 0}
                  textAnchor={manyEquipmentBars ? "end" : "middle"}
                  tick={{ fill: "#94a3b8", fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  width={30}
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  stackId="a"
                  fill="#22C55E"
                />
                <Bar
                  dataKey="open"
                  name="Open"
                  stackId="a"
                  fill="#A855F7"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* ─── Row E: equipment requiring attention ─────────── */}
      <ChartCard title="Equipment Requiring Attention">
        <div className="mt-3 max-h-96 overflow-y-auto pr-1">
          {analytics.attentionEquipment.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#22C55E]/25 bg-[#22C55E]/5 px-3 py-2.5">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.7)]"
                aria-hidden
              />
              <p className="text-xs text-[#4ade80]">
                All equipment healthy — no units below the attention threshold.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Equipment
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Location
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Health
                  </TableHead>
                  <TableHead className="text-right text-[10px] uppercase tracking-widest text-muted-foreground">
                    Risk
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.attentionEquipment.map((row) => {
                  const health = healthById(row.id);
                  if (!health) return null;
                  return (
                    <TableRow key={row.id} className="border-border/40">
                      <TableCell className="text-sm font-medium text-foreground">
                        {row.name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.location}
                      </TableCell>
                      <TableCell>
                        <HealthScoreBar health={health} className="min-w-[110px]" />
                      </TableCell>
                      <TableCell className="text-right">
                        <RiskLevelBadge level={row.riskLevel} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </ChartCard>
    </div>
  );
}

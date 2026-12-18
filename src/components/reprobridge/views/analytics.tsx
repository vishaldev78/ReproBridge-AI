"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Analytics view: real aggregates from the
// workspace database. Charts use theme CSS vars (dark-mode safe).
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { BadgeCheck, Inbox, Percent, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { AnalyticsDTO } from "@/lib/reprobridge/types";
import { PageHeader, StatCard } from "../widgets";
import { SkeletonList, StatePanel } from "../state-panel";
import type { ViewProps } from "../use-hash-route";

// ── Local constants & helpers ───────────────────────────────────

const TOOLTIP_STYLE = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  color: "var(--popover-foreground)",
} as const;

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" } as const;

const SEVERITY_CHART_COLOR: Record<string, string> = {
  P1: "var(--chart-4)",
  P2: "var(--chart-3)",
  P3: "var(--chart-1)",
  P4: "var(--chart-5)",
};

const RESOLUTION_TONE: Record<string, string> = {
  CONFIRMED: "text-success",
  REOPENED: "text-danger",
  REQUESTED: "text-warning",
  NOT_REQUESTED: "text-muted-foreground",
};

function fmtRate(rate: number): string {
  return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}%`;
}

function fmtHours(hours: number): string {
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
}

function shortDay(day: string): string {
  const d = parseISO(day);
  return Number.isNaN(d.getTime()) ? day : format(d, "MMM d");
}

function legendText(value: string) {
  return <span style={{ color: "var(--muted-foreground)", fontSize: 12 }}>{value}</span>;
}

function ChartTooltip() {
  return (
    <Tooltip
      contentStyle={TOOLTIP_STYLE}
      labelStyle={{ color: "var(--popover-foreground)" }}
      itemStyle={{ color: "var(--popover-foreground)" }}
    />
  );
}

function PanelCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="border-border/70">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>Computed from live data.</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">{children}</CardContent>
    </Card>
  );
}

// ── Chart cards ─────────────────────────────────────────────────

function CasesPerDayCard({ rows }: { rows: AnalyticsDTO["casesByDay"] }) {
  return (
    <PanelCard title="Cases per day">
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No cases created yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--border)" }} minTickGap={24} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={32} />
            {ChartTooltip()}
            <Area type="monotone" dataKey="count" name="Cases" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.25} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </PanelCard>
  );
}

function StatusDistributionCard({ rows }: { rows: AnalyticsDTO["byStatus"] }) {
  const data = rows.map((r) => ({ name: r.status.replaceAll("_", " "), count: r.count }));
  return (
    <PanelCard title="Status distribution">
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No cases yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(200, data.length * 36 + 40)}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
            <YAxis type="category" dataKey="name" width={150} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            {ChartTooltip()}
            <Bar dataKey="count" name="Cases" fill="var(--chart-2)" radius={[0, 4, 4, 0]} barSize={16} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </PanelCard>
  );
}

function SeverityDonutCard({ rows }: { rows: AnalyticsDTO["bySeverity"] }) {
  return (
    <PanelCard title="Severity mix">
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No cases yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie data={rows} dataKey="count" nameKey="severity" innerRadius={55} outerRadius={80} paddingAngle={2} stroke="var(--background)" strokeWidth={2}>
              {rows.map((r) => (
                <Cell key={r.severity} fill={SEVERITY_CHART_COLOR[r.severity] ?? SEVERITY_CHART_COLOR.P4} />
              ))}
            </Pie>
            {ChartTooltip()}
            <Legend formatter={legendText} iconType="circle" iconSize={8} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </PanelCard>
  );
}

// ── List cards ──────────────────────────────────────────────────

function TopErrorSignaturesCard({ rows }: { rows: AnalyticsDTO["topErrorSignatures"] }) {
  return (
    <PanelCard title="Top error signatures">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No error signatures extracted yet.</p>
      ) : (
        <div>
          {rows.map((r, i) => (
            <div key={r.signature} className="flex items-start justify-between gap-3 py-1.5">
              <div className="flex min-w-0 items-start gap-2">
                <span className="w-5 shrink-0 text-right font-mono text-xs text-muted-foreground">{i + 1}</span>
                <span className="break-all font-mono text-xs text-foreground">{r.signature}</span>
              </div>
              <Badge variant="secondary" className="shrink-0 font-mono text-xs">{r.count}</Badge>
            </div>
          ))}
        </div>
      )}
    </PanelCard>
  );
}

function ResolutionOutcomesCard({ rows }: { rows: AnalyticsDTO["resolutionCounts"] }) {
  return (
    <PanelCard title="Resolution outcomes">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No resolution activity yet.</p>
      ) : (
        <div>
          {rows.map((r) => (
            <div key={r.status} className="flex items-center justify-between gap-3 py-1.5">
              <span className={`text-sm font-medium ${RESOLUTION_TONE[r.status] ?? "text-foreground"}`}>
                {r.status.replaceAll("_", " ")}
              </span>
              <span className="text-sm font-medium tabular-nums text-foreground">{r.count}</span>
            </div>
          ))}
        </div>
      )}
    </PanelCard>
  );
}

// ── Main view ───────────────────────────────────────────────────

export function AnalyticsView({ navigate }: ViewProps) {
  const [data, setData] = useState<AnalyticsDTO | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<AnalyticsDTO>("/api/analytics"));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError("INTERNAL", "Unexpected error while loading analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reload]);

  const totals = data?.totals;

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Real aggregates from the workspace database — no synthetic numbers." />

      {error ? (
        <StatePanel
          state="error"
          title="Could not load analytics"
          description={error.message}
          action={error.retryable ? { label: "Retry", onClick: () => setReload((n) => n + 1) } : undefined}
        />
      ) : !data || !totals ? (
        <SkeletonList rows={6} />
      ) : totals.cases === 0 ? (
        <StatePanel
          state="empty"
          title="No analytics yet"
          description="Run the pipeline to generate data — create a support case, run AI analysis and hand off a kit."
          action={{ label: "Go to Support Inbox", onClick: () => navigate("/inbox") }}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Kit approval rate"
              value={data.kitApprovalRate === null ? "—" : fmtRate(data.kitApprovalRate)}
              hint={data.kitApprovalRate === null ? "no review decisions yet" : "approved / (approved + rejected)"}
              icon={<Percent className="h-4 w-4" />}
            />
            <StatCard
              label="Avg hours to handoff"
              value={data.avgHoursToHandoff === null ? "—" : fmtHours(data.avgHoursToHandoff)}
              hint={data.avgHoursToHandoff === null ? "no handoffs yet" : "case creation → engineering handoff"}
              icon={<Timer className="h-4 w-4" />}
            />
            <StatCard label="Open cases" value={totals.openCases} hint={`${totals.cases} total cases`} icon={<Inbox className="h-4 w-4" />} />
            <StatCard label="Confirmed resolved" value={totals.resolvedCases} hint={`${totals.bugs} engineering bugs filed`} tone="success" icon={<BadgeCheck className="h-4 w-4" />} />
          </div>

          <CasesPerDayCard rows={data.casesByDay} />

          <div className="grid gap-4 lg:grid-cols-2">
            <StatusDistributionCard rows={data.byStatus} />
            <SeverityDonutCard rows={data.bySeverity} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <TopErrorSignaturesCard rows={data.topErrorSignatures} />
            <ResolutionOutcomesCard rows={data.resolutionCounts} />
          </div>
        </>
      )}
    </div>
  );
}

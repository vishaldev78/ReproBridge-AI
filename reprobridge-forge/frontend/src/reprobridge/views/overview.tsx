"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Overview view: command center computed from
// live workspace data. Honest states only, nothing hardcoded.
// ═══════════════════════════════════════════════════════════════

import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowRightLeft, BadgeCheck, BarChart3, ChevronRight, FlaskConical,
  GitPullRequest, Inbox, ScanSearch,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { AuditDTO, OverviewDTO } from "@/lib/reprobridge/types";
import { PageHeader, StatCard } from "../widgets";
import { SkeletonList, StatePanel } from "../state-panel";
import type { ViewProps } from "../use-hash-route";

// ── Local constants & helpers ───────────────────────────────────

const SEVERITY_CHIP: Record<string, string> = {
  P1: "border-danger/40 bg-danger/10 text-danger",
  P2: "border-warning/40 bg-warning/10 text-warning",
  P3: "border-primary/40 bg-primary/10 text-primary",
  P4: "border-border bg-muted text-muted-foreground",
};

const OUTCOME_STYLE: Record<string, string> = {
  OK: "border-success/40 bg-success/10 text-success",
  PARTIAL: "border-warning/40 bg-warning/10 text-warning",
  ERROR: "border-danger/40 bg-danger/10 text-danger",
};

const INTEGRATIONS: { key: string; label: string }[] = [
  { key: "ai", label: "AI analysis engine" },
  { key: "jira", label: "Jira" },
  { key: "jsm", label: "Jira Service Management" },
  { key: "bitbucket", label: "Bitbucket" },
  { key: "confluence", label: "Confluence" },
  { key: "teamwork", label: "Teamwork Graph" },
];

function actorVariant(actor: string): "default" | "secondary" | "outline" {
  const a = actor.toLowerCase();
  if (a === "ai") return "secondary";
  if (a === "system") return "outline";
  return "default";
}

function relativeTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "unknown time" : formatDistanceToNow(d, { addSuffix: true });
}

function PanelCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Card className="rb-shadow rounded-xl border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">{children}</CardContent>
    </Card>
  );
}

// ── Dashboard building blocks ───────────────────────────────────

const WORKFLOW_STEPS = [
  {
    route: "/inbox",
    icon: Inbox,
    title: "Capture",
    body: "Pull bug reports from Jira Service Management or create them here.",
  },
  {
    route: "/intelligence",
    icon: ScanSearch,
    title: "Understand",
    body: "AI extracts facts — each anchored to an exact ticket quote.",
  },
  {
    route: "/kits",
    icon: FlaskConical,
    title: "Reproduce",
    body: "AI drafts a step-by-step reproduction kit for human review.",
  },
  {
    route: "/bridge",
    icon: ArrowRightLeft,
    title: "Hand off",
    body: "Approved kit becomes an engineering bug with evidence attached.",
  },
  {
    route: "/resolution",
    icon: BadgeCheck,
    title: "Verify",
    body: "A human confirms the customer is truly unblocked after the fix.",
  },
  {
    route: "/analytics",
    icon: BarChart3,
    title: "Measure",
    body: "Time-to-reproduction and blocked duplicates, computed live.",
  },
] as const;

function HowItWorksCard({ navigate }: { navigate: (to: string) => void }) {
  return (
    <Card className="relative overflow-hidden rounded-xl border-border/60 rb-shadow-md">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.07] via-transparent to-primary/[0.05]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
      />
      <CardHeader className="relative pb-4">
        <CardTitle className="text-lg">From customer bug to verified fix</CardTitle>
        <CardDescription className="max-w-2xl">
          One connected pipeline — every stage below is live. Click any step to open it.
        </CardDescription>
      </CardHeader>
      <CardContent className="relative p-4 pt-0">
        <ol className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STEPS.map((step, i) => (
            <li key={step.route}>
              <button
                type="button"
                onClick={() => navigate(step.route)}
                aria-label={`Open ${step.title}`}
                className="group flex h-full w-full items-start gap-3 rounded-xl border border-border/80 bg-card/80 p-3.5 text-left backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <step.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-1.5">
                    <span className="text-sm font-semibold text-foreground">{step.title}</span>
                    <span className="font-mono text-[10px] font-semibold text-muted-foreground/60">0{i + 1}</span>
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{step.body}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function DemoBanner({ busy, onPurge }: { busy: boolean; onPurge: () => void }) {
  return (
    <Card className="rounded-xl border-warning/40 bg-warning/10">
      <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-sm font-medium text-foreground">
            This workspace contains synthetic demo tickets — every demo record is labeled SYNTHETIC.
          </p>
        </div>
        <Button variant="outline" onClick={onPurge} disabled={busy} className="shrink-0">
          Remove demo data
        </Button>
      </CardContent>
    </Card>
  );
}

function FunnelCard({ funnel }: { funnel: OverviewDTO["funnel"] }) {
  return (
    <PanelCard title="Pipeline funnel" description="Live counts for every pipeline stage.">
      <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center md:justify-between">
        {funnel.map((stage, i) => (
          <Fragment key={stage.stage}>
            {i > 0 ? (
              <ChevronRight className="h-4 w-4 shrink-0 self-center rotate-90 text-muted-foreground md:rotate-0" aria-hidden />
            ) : null}
            <div className="min-w-0 flex-1 rounded-lg border border-border bg-muted/40 px-3 py-3 text-center">
              <p className="text-2xl font-semibold tabular-nums text-foreground">{stage.count}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{stage.label}</p>
            </div>
          </Fragment>
        ))}
      </div>
    </PanelCard>
  );
}

function StatusDistribution({ rows }: { rows: OverviewDTO["byStatus"] }) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.status}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-foreground">{r.status.replaceAll("_", " ")}</span>
            <span className="font-medium tabular-nums text-foreground">{r.count}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((r.count / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function SeverityMix({ rows }: { rows: OverviewDTO["bySeverity"] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {rows.map((r) => (
        <span
          key={r.severity}
          className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 ${
            SEVERITY_CHIP[r.severity] ?? SEVERITY_CHIP.P4
          }`}
        >
          <span className="font-mono text-xs font-semibold">{r.severity}</span>
          <span className="text-sm font-medium tabular-nums">{r.count}</span>
        </span>
      ))}
    </div>
  );
}

function IntegrationsCard({ integrations }: { integrations: Record<string, boolean> }) {
  return (
    <PanelCard title="Integrations" description="Live connectivity as reported by the server.">
      <div>
        {INTEGRATIONS.map((item, i) => {
          const connected = integrations[item.key] === true;
          return (
            <Fragment key={item.key}>
              {i > 0 ? <Separator className="my-2" /> : null}
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${connected ? "bg-success" : "bg-muted-foreground/30"}`} aria-hidden />
                  <span className="truncate text-sm text-foreground">{item.label}</span>
                </div>
                {connected ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-success">
                    Connected
                  </span>
                ) : (
                  <span className="shrink-0 text-sm font-medium text-muted-foreground">Not connected</span>
                )}
              </div>
            </Fragment>
          );
        })}
      </div>
    </PanelCard>
  );
}

function AuditRow({ entry }: { entry: AuditDTO }) {
  const outcomeClass = OUTCOME_STYLE[entry.outcome] ?? "border-border bg-muted text-muted-foreground";
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
      <Badge variant={actorVariant(entry.actor)} className="shrink-0 text-xs">{entry.actor}</Badge>
      <span className="font-mono text-xs text-foreground">{entry.action}</span>
      {entry.entityId ? (
        <span className="font-mono text-xs text-muted-foreground">
          {entry.entityType ? `${entry.entityType} ` : ""}
          {entry.entityId}
        </span>
      ) : null}
      <Badge variant="outline" className={`shrink-0 text-xs ${outcomeClass}`}>{entry.outcome}</Badge>
      <span className="ml-auto text-xs text-muted-foreground">{relativeTime(entry.createdAt)}</span>
    </li>
  );
}

function RecentActivityCard({ entries, onOpenLog }: { entries: AuditDTO[]; onOpenLog: () => void }) {
  return (
    <PanelCard title="Recent activity" description="Latest audit entries with actor and outcome.">
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {entries.slice(0, 10).map((e) => (
            <AuditRow key={e.id} entry={e} />
          ))}
        </ul>
      )}
      <div className="mt-2 flex justify-end">
        <Button variant="link" className="h-9 px-2" onClick={onOpenLog}>View full audit log</Button>
      </div>
    </PanelCard>
  );
}

// ── Main view ───────────────────────────────────────────────────

export function OverviewView({ navigate }: ViewProps) {
  const [data, setData] = useState<OverviewDTO | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<OverviewDTO>("/api/overview"));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError("INTERNAL", "Unexpected error while loading overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reload]);

  const purgeDemo = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api<{ deleted: number }>("/api/demo", { json: { action: "purge" } });
      toast.success(`Removed ${res.deleted} demo record${res.deleted === 1 ? "" : "s"}`);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not remove demo data.");
    } finally {
      setBusy(false);
    }
  }, [load]);

  const seedDemo = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api<{ created: { key: string; id: string }[]; skipped: number }>("/api/demo", { json: { action: "seed" } });
      toast.success(`Loaded ${res.created.length} synthetic demo tickets`, {
        description: res.skipped > 0 ? `${res.skipped} existing demo records were kept.` : undefined,
      });
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not load demo tickets.");
    } finally {
      setBusy(false);
    }
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Live command center for your bug-to-fix pipeline."
      />

      <HowItWorksCard navigate={navigate} />

      {error ? (
        <StatePanel
          state="error"
          title="Could not load overview"
          description={error.message}
          action={error.retryable ? { label: "Retry", onClick: () => setReload((n) => n + 1) } : undefined}
        />
      ) : !data ? (
        <SkeletonList rows={6} />
      ) : (
        <>
          {data.demoDataPresent ? <DemoBanner busy={busy} onPurge={() => void purgeDemo()} /> : null}

          {data.totals.cases === 0 ? (
            <StatePanel
              state="empty"
              title="Your workspace is empty"
              description="Follow the flow: Support case → AI intelligence → Reproduction kit → Engineering handoff → Verified resolution."
              action={{ label: "Go to Support Inbox", onClick: () => navigate("/inbox") }}
              secondaryAction={{ label: "Load 5 synthetic demo tickets", onClick: () => void seedDemo() }}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                <StatCard label="Cases" value={data.totals.cases} hint={`${data.totals.openCases} open`} icon={<Inbox className="h-4 w-4" />} />
                <StatCard label="AI analyses" value={data.totals.analyses} icon={<ScanSearch className="h-4 w-4" />} />
                <StatCard label="Approved kits" value={data.totals.approvedKits} hint={`${data.totals.kits} drafted in total`} icon={<FlaskConical className="h-4 w-4" />} />
                <StatCard label="Engineering handoffs" value={data.totals.handoffs} icon={<ArrowRightLeft className="h-4 w-4" />} />
                <StatCard label="Jira-linked bugs" value={data.totals.jiraLinkedBugs} hint="real Jira writes only" icon={<GitPullRequest className="h-4 w-4" />} />
                <StatCard label="Confirmed resolved" value={data.totals.resolvedCases} tone="success" icon={<BadgeCheck className="h-4 w-4" />} />
              </div>

              <FunnelCard funnel={data.funnel} />

              <div className="grid gap-4 md:grid-cols-2">
                <PanelCard title="Status distribution" description="Cases per pipeline status.">
                  {data.byStatus.length === 0 ? <p className="text-sm text-muted-foreground">No cases yet.</p> : <StatusDistribution rows={data.byStatus} />}
                </PanelCard>
                <PanelCard title="Severity mix" description="How urgent the open workload is.">
                  {data.bySeverity.length === 0 ? <p className="text-sm text-muted-foreground">No cases yet.</p> : <SeverityMix rows={data.bySeverity} />}
                </PanelCard>
              </div>

              <IntegrationsCard integrations={data.integrations} />

              <RecentActivityCard entries={data.recentAudit} onOpenLog={() => navigate("/settings")} />
            </>
          )}
        </>
      )}
    </div>
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Shared widgets (badges, cards, headers, chips)
// ═══════════════════════════════════════════════════════════════

import { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  CaseStatus,
  DataSource,
  KitStatus,
  LinkStatus,
  ResolutionStatus,
} from "@/lib/reprobridge/types";

// ── Status badges ───────────────────────────────────────────────

const CASE_STATUS_STYLE: Record<CaseStatus, string> = {
  NEW: "bg-muted text-muted-foreground border-transparent",
  ANALYZING: "bg-warning/15 text-warning border-warning/30",
  ANALYZED: "bg-primary/15 text-primary border-primary/30",
  KIT_DRAFTED: "bg-primary/15 text-primary border-primary/30",
  HANDED_OFF: "bg-primary/15 text-primary border-primary/30",
  AWAITING_VERIFICATION: "bg-warning/15 text-warning border-warning/30",
  RESOLVED: "bg-success/15 text-success border-success/30",
  REOPENED: "bg-danger/15 text-danger border-danger/30",
  CLOSED: "bg-muted text-muted-foreground border-transparent",
};

export function CaseStatusBadge({ status }: { status?: CaseStatus }) {
  if (!status) return <Badge variant="outline" className="font-medium">unknown</Badge>;
  return (
    <Badge variant="outline" className={cn("font-medium", CASE_STATUS_STYLE[status])}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

const SEVERITY_STYLE: Record<string, string> = {
  P1: "bg-danger/15 text-danger border-danger/30",
  P2: "bg-warning/15 text-warning border-warning/30",
  P3: "bg-primary/15 text-primary border-primary/30",
  P4: "bg-muted text-muted-foreground border-transparent",
};

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <Badge variant="outline" className={cn("font-mono text-xs", SEVERITY_STYLE[severity] ?? SEVERITY_STYLE.P4)}>
      {severity}
    </Badge>
  );
}

const KIT_STATUS_STYLE: Record<KitStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground border-transparent",
  IN_REVIEW: "bg-warning/15 text-warning border-warning/30",
  APPROVED: "bg-success/15 text-success border-success/30",
  REJECTED: "bg-danger/15 text-danger border-danger/30",
};

export function KitStatusBadge({ status }: { status?: KitStatus }) {
  if (!status) return <Badge variant="outline" className="font-medium">unknown</Badge>;
  return (
    <Badge variant="outline" className={cn("font-medium", KIT_STATUS_STYLE[status])}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

const LINK_STATUS_STYLE: Record<LinkStatus, string> = {
  CREATED: "bg-muted text-muted-foreground border-transparent",
  PR_LINKED: "bg-primary/15 text-primary border-primary/30",
  FIX_VERSION_SET: "bg-primary/15 text-primary border-primary/30",
  VERIFIED: "bg-success/15 text-success border-success/30",
  STALE: "bg-warning/15 text-warning border-warning/30",
};

export function LinkStatusBadge({ status }: { status?: LinkStatus }) {
  if (!status) return <Badge variant="outline" className="font-medium">unknown</Badge>;
  return (
    <Badge variant="outline" className={cn("font-medium", LINK_STATUS_STYLE[status])}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

const RESOLUTION_STYLE: Record<ResolutionStatus, string> = {
  NOT_REQUESTED: "bg-muted text-muted-foreground border-transparent",
  REQUESTED: "bg-warning/15 text-warning border-warning/30",
  CONFIRMED: "bg-success/15 text-success border-success/30",
  REOPENED: "bg-danger/15 text-danger border-danger/30",
};

export function ResolutionBadge({ status }: { status?: ResolutionStatus }) {
  if (!status) return <Badge variant="outline" className="font-medium">unknown</Badge>;
  return (
    <Badge variant="outline" className={cn("font-medium", RESOLUTION_STYLE[status])}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

export function PrStateBadge({ state }: { state: "OPEN" | "MERGED" | "DECLINED" }) {
  const style =
    state === "MERGED"
      ? "bg-success/15 text-success border-success/30"
      : state === "DECLINED"
        ? "bg-danger/15 text-danger border-danger/30"
        : "bg-primary/15 text-primary border-primary/30";
  return (
    <Badge variant="outline" className={cn("font-medium", style)}>
      {state}
    </Badge>
  );
}

export function DataSourceBadge({ dataSource }: { dataSource: DataSource }) {
  return dataSource === "SYNTHETIC_SEED" ? (
    <Badge
      variant="outline"
      className="border-warning/40 bg-warning/10 font-medium text-warning"
      title="This record is a clearly-labeled synthetic demo ticket, not a real customer case."
    >
      SYNTHETIC
    </Badge>
  ) : (
    <Badge variant="outline" className="bg-muted text-muted-foreground border-transparent">
      USER
    </Badge>
  );
}

// ── Layout helpers ──────────────────────────────────────────────

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 pb-1 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-tight md:text-2xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "text-success"
      : tone === "warning"
        ? "text-warning"
        : tone === "danger"
          ? "text-danger"
          : "text-foreground";
  const iconToneClass =
    tone === "success"
      ? "bg-success/10 text-success"
      : tone === "warning"
        ? "bg-warning/10 text-warning"
        : tone === "danger"
          ? "bg-danger/10 text-danger"
          : "bg-primary/10 text-primary";
  return (
    <Card className="rb-shadow rounded-xl border-border/60 transition-shadow duration-200 hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={cn("mt-1.5 text-[26px] font-bold leading-none tabular-nums", toneClass)}>{value}</p>
          {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {icon ? <div className={cn("rounded-lg p-2 shrink-0", iconToneClass)}>{icon}</div> : null}
      </CardContent>
    </Card>
  );
}

export function InfoRow({ label, value, mono }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className={cn("text-right text-sm font-medium", mono && "font-mono text-xs")}>{value}</span>
    </div>
  );
}

export function EvidenceChip({
  quote,
  id,
  onAttach,
  attached,
}: {
  quote: string;
  id: string;
  attached?: boolean;
  onAttach?: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        "group flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
        attached
          ? "border-success/40 bg-success/5"
          : "border-border bg-muted/40 hover:border-primary/40 hover:bg-accent/40"
      )}
    >
      <div className="min-w-0">
        <span className="mr-1.5 font-mono text-[10px] font-bold text-primary">{id}</span>
        <span className="italic text-muted-foreground">“{quote.length > 180 ? `${quote.slice(0, 180)}…` : quote}”</span>
      </div>
      {onAttach ? (
        <Button
          size="sm"
          variant={attached ? "outline" : "secondary"}
          className="h-7 shrink-0 px-2 text-xs"
          onClick={() => onAttach(id)}
        >
          {attached ? "Detach" : "Attach"}
        </Button>
      ) : null}
    </div>
  );
}

export function ScoreBar({ value, max = 1 }: { value: number; max?: number }) {
  const pct = Math.max(2, Math.min(100, Math.round((value / max) * 100)));
  const tone = pct >= 70 ? "bg-danger" : pct >= 45 ? "bg-warning" : "bg-primary";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{value.toFixed(2)}</span>
    </div>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

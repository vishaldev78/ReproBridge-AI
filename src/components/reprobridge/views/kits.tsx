"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Reproduction Kits list.
// Each row surfaces its evidence-gate state up front: a kit with
// gate issues cannot be submitted or approved — by design.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import { formatDistanceToNow } from "date-fns";
import { ChevronRight } from "lucide-react";

import { api } from "@/lib/reprobridge/client/api-client";
import type { CaseDTO, CaseStatus, DataSource, KitStatus, Severity } from "@/lib/reprobridge/types";
import { SkeletonList, StatePanel } from "../state-panel";
import { CaseStatusBadge, DataSourceBadge, KitStatusBadge, PageHeader, SeverityBadge } from "../widgets";
import type { ViewProps } from "../use-hash-route";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface KitRow {
  kitId: string;
  kitStatus: KitStatus;
  kitVersion: number;
  gateIssues: number;
  caseKey: string;
  caseTitle: string;
  caseSeverity: Severity;
  caseStatus: CaseStatus;
  caseDataSource: DataSource;
  updatedAt: string;
}

const STATUS_FILTERS: { value: "ALL" | KitStatus; label: string }[] = [
  { value: "ALL", label: "All kit statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "IN_REVIEW", label: "In review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

function KitRowCard({ row, navigate }: { row: KitRow; navigate: (to: string) => void }) {
  const open = () => navigate(`/kits/${row.kitId}`);
  const gateClean = row.gateIssues === 0;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKeyDown}
      aria-label={`Open kit ${row.caseKey} v${row.kitVersion}`}
      className="cursor-pointer px-4 pb-4 pt-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <KitStatusBadge status={row.kitStatus} />
            <span className="shrink-0 font-mono text-sm font-semibold">{row.caseKey}</span>
            <span className="truncate text-sm font-medium">{row.caseTitle}</span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <SeverityBadge severity={row.caseSeverity} />
            <DataSourceBadge dataSource={row.caseDataSource} />
            <Badge variant="outline" className="font-mono text-xs">
              v{row.kitVersion}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "text-xs",
                gateClean
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-danger/30 bg-danger/10 text-danger"
              )}
            >
              {gateClean ? "0 gate issues" : `${row.gateIssues} gate issues`}
            </Badge>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <CaseStatusBadge status={row.caseStatus} />
          <span>Updated {formatDistanceToNow(new Date(row.updatedAt), { addSuffix: true })}</span>
        </div>
      </div>
    </Card>
  );
}

export function KitsView({ navigate }: ViewProps) {
  const [rows, setRows] = useState<KitRow[]>([]);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | KitStatus>("ALL");

  const fetchCases = useCallback(() => api<{ items: CaseDTO[] }>("/api/cases?pageSize=50"), []);

  const applyRows = useCallback((data: { items: CaseDTO[] }) => {
    const sorted = [...data.items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const flat: KitRow[] = [];
    for (const c of sorted) {
      for (const k of c.kits) {
        flat.push({
          kitId: k.id,
          kitStatus: k.status,
          kitVersion: k.version,
          gateIssues: k.validationErrorCount,
          caseKey: c.key,
          caseTitle: c.title,
          caseSeverity: c.severity,
          caseStatus: c.status,
          caseDataSource: c.dataSource,
          updatedAt: c.updatedAt,
        });
      }
    }
    setRows(flat);
    setPhase("ready");
  }, []);

  const applyError = useCallback((e: unknown) => {
    setErrorMsg(e instanceof Error ? e.message : "Failed to load kits.");
    setPhase("error");
  }, []);

  // setState happens only in promise callbacks (never synchronously in the effect).
  useEffect(() => {
    fetchCases().then(applyRows, applyError);
  }, [fetchCases, applyRows, applyError]);

  const retry = useCallback(() => {
    setPhase("loading");
    setErrorMsg(null);
    fetchCases().then(applyRows, applyError);
  }, [fetchCases, applyRows, applyError]);

  const visible = useMemo(
    () => (filter === "ALL" ? rows : rows.filter((r) => r.kitStatus === filter)),
    [rows, filter]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reproduction Kits"
        description="Every step must cite evidence or be an explicit hypothesis. Approve is blocked otherwise — by design."
        actions={
          <Select value={filter} onValueChange={(v) => setFilter(v as "ALL" | KitStatus)}>
            <SelectTrigger
              aria-label="Filter kits by status"
              className="min-h-[44px] w-52 bg-background"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {phase === "loading" ? <SkeletonList rows={5} /> : null}

      {phase === "error" ? (
        <StatePanel
          state="error"
          title="Could not load kits"
          description={errorMsg ?? undefined}
          action={{ label: "Retry", onClick: retry }}
        />
      ) : null}

      {phase === "ready" && rows.length === 0 ? (
        <StatePanel
          state="empty"
          title="No kits yet"
          description="Kits are drafted by AI from an evidence-backed analysis, then reviewed by a human."
          action={{ label: "Open Support Inbox", onClick: () => navigate("/inbox") }}
        />
      ) : null}

      {phase === "ready" && rows.length > 0 ? (
        <div className="space-y-3">
          {visible.map((r) => (
            <KitRowCard key={r.kitId} row={r} navigate={navigate} />
          ))}
          {visible.length === 0 ? (
            <StatePanel
              state="empty"
              compact
              title="No kits match this filter"
              description="Switch the status filter to see the rest of the kits."
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

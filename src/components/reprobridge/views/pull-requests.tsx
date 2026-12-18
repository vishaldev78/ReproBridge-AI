"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Pull Requests view.
// PR facts recorded against engineering bugs. The Bitbucket
// integration is NOT connected here, so every entry below is a
// user-recorded fact — nothing is fetched or claimed automatically.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, GitMerge, GitPullRequest } from "lucide-react";

import { api } from "@/lib/reprobridge/client/api-client";
import type { EngineeringLinkDTO, PrDTO } from "@/lib/reprobridge/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonList, StatePanel } from "../state-panel";
import { PageHeader, PrStateBadge, StatCard } from "../widgets";
import type { ViewProps } from "../use-hash-route";

type PrState = PrDTO["state"];
type PrStateFilter = PrState | "ALL";

// ── helpers ─────────────────────────────────────────────────────

function rel(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "";
  }
}

interface PrRowModel {
  link: EngineeringLinkDTO;
  pr: PrDTO;
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; links: EngineeringLinkDTO[] };

function timeOf(iso: string): number {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

// ═══════════════════════════════════════════════════════════════
// PullRequestsView
// ═══════════════════════════════════════════════════════════════

export function PullRequestsView({ navigate }: ViewProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [stateFilter, setStateFilter] = useState<PrStateFilter>("ALL");

  const reload = useCallback(() => {
    setLoad({ status: "loading" });
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<{ items: EngineeringLinkDTO[] }>("/api/engineering")
      .then((res) => {
        if (!cancelled) setLoad({ status: "ready", links: res.items });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoad({
          status: "error",
          message: err instanceof Error ? err.message : "Unknown error while loading pull requests.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // All recorded PRs (filter-independent, used for the stat strip).
  const allPrs = useMemo<PrDTO[]>(
    () => (load.status === "ready" ? load.links.flatMap((l) => l.pullRequests) : []),
    [load]
  );

  // Visible rows: flattened link+PR pairs, filtered by state, newest first.
  const rows = useMemo<PrRowModel[]>(() => {
    if (load.status !== "ready") return [];
    const flattened = load.links.flatMap((link) => link.pullRequests.map((pr) => ({ link, pr })));
    const filteredRows =
      stateFilter === "ALL" ? flattened : flattened.filter((r) => r.pr.state === stateFilter);
    return [...filteredRows].sort((a, b) => timeOf(b.pr.checkedAt) - timeOf(a.pr.checkedAt));
  }, [load, stateFilter]);

  const totalPrs = allPrs.length;
  const mergedCount = allPrs.filter((p) => p.state === "MERGED").length;
  const openCount = allPrs.filter((p) => p.state === "OPEN").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pull Requests"
        description="PR facts recorded against engineering bugs. States are user-recorded until the Bitbucket integration is really connected."
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="rb-pr-state-filter" className="text-sm text-muted-foreground">
              PR state
            </Label>
            <Select value={stateFilter} onValueChange={(v) => setStateFilter(v as PrStateFilter)}>
              <SelectTrigger id="rb-pr-state-filter" className="min-h-10 w-44" aria-label="Filter by PR state">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All states</SelectItem>
                <SelectItem value="OPEN">OPEN</SelectItem>
                <SelectItem value="MERGED">MERGED</SelectItem>
                <SelectItem value="DECLINED">DECLINED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      {load.status === "ready" ? (
        <StatePanel
          state="disconnected"
          compact
          className="items-start text-left"
          title="Bitbucket integration is not connected"
          description="Bitbucket integration is not connected in this environment. PR entries below are user-recorded facts — nothing is fetched or claimed automatically."
        />
      ) : null}

      {load.status === "loading" ? (
        <SkeletonList rows={4} />
      ) : load.status === "error" ? (
        <StatePanel
          state="error"
          title="Could not load pull requests"
          description={load.message}
          action={{ label: "Retry", onClick: reload }}
        />
      ) : totalPrs === 0 ? (
        <StatePanel
          state="empty"
          title="No pull requests recorded yet"
          description="Record one from the Engineering Bridge view against an engineering bug."
          action={{ label: "Open Engineering Bridge", onClick: () => navigate("/bridge") }}
        />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <StatCard
              label="Recorded PRs"
              value={totalPrs}
              icon={<GitPullRequest className="h-4 w-4" aria-hidden />}
            />
            <StatCard label="Open" value={openCount} tone="default" />
            <StatCard label="Merged" value={mergedCount} tone="success" />
          </div>

          {rows.length === 0 ? (
            <StatePanel
              state="empty"
              title="No pull requests match this filter"
              description="Try a different PR state filter."
            />
          ) : (
            <div className="space-y-2">
              {rows.map(({ link, pr }) => (
                <Card key={pr.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="font-mono text-sm font-semibold">
                        {pr.repo}#{pr.prNumber}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm" title={pr.title}>
                        {pr.title || "(no title recorded)"}
                      </span>
                      {pr.prUrl ? (
                        <a
                          href={pr.prUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-8 items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
                          aria-label={`Open pull request ${pr.repo}#${pr.prNumber}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                          URL
                        </a>
                      ) : null}
                      <PrStateBadge state={pr.state} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>bug</span>
                      <Button
                        variant="link"
                        className="h-auto min-h-0 p-0 font-mono text-xs"
                        onClick={() => navigate("/bridge")}
                      >
                        {link.bugRef}
                      </Button>
                      <span aria-hidden>·</span>
                      <span>case {link.caseKey}</span>
                      <span aria-hidden>·</span>
                      <span>updated {rel(pr.checkedAt)}</span>
                      {pr.note ? <span className="italic">· {pr.note}</span> : null}
                    </div>
                    {pr.state === "MERGED" ? (
                      <p className="flex items-start gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-xs text-warning">
                        <GitMerge className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                        <span>
                          PR merge recorded as a fact only — it does NOT change the customer
                          case&apos;s resolution status.
                        </span>
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Engineering Bridge view.
// Approved kits become engineering bugs after an explicit handoff.
// Honesty rules enforced here:
//   - jiraIssueKey === null  => no Jira issue exists; never fake one.
//   - A MERGED pull request is recorded as a FACT only and never
//     resolves the customer case.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  Bug,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  Tag,
  TimerOff,
} from "lucide-react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import { LINK_STATUSES } from "@/lib/reprobridge/types";
import type { EngineeringLinkDTO, LinkStatus, PrDTO } from "@/lib/reprobridge/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { SkeletonList, StatePanel } from "../state-panel";
import {
  InfoRow,
  KitStatusBadge,
  LinkStatusBadge,
  PageHeader,
  PrStateBadge,
  StatCard,
} from "../widgets";
import type { ViewProps } from "../use-hash-route";

const BUG_STATUSES = ["OPEN", "IN_PROGRESS", "FIXED"] as const;
type BugStatus = (typeof BUG_STATUSES)[number];
type PrState = PrDTO["state"];

const BUG_STATUS_LABEL: Record<BugStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  FIXED: "Fixed",
};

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

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; links: EngineeringLinkDTO[] };

// ═══════════════════════════════════════════════════════════════
// BridgeView
// ═══════════════════════════════════════════════════════════════

export function BridgeView({ navigate }: ViewProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [linkFilter, setLinkFilter] = useState<LinkStatus | "ALL">("ALL");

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
          message: err instanceof Error ? err.message : "Unknown error while loading engineering links.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const replaceLink = useCallback((updated: EngineeringLinkDTO) => {
    setLoad((prev) =>
      prev.status === "ready"
        ? { ...prev, links: prev.links.map((l) => (l.id === updated.id ? updated : l)) }
        : prev
    );
  }, []);

  const handleBugStatusChange = async (link: EngineeringLinkDTO, value: string) => {
    const bugStatus = value as BugStatus;
    try {
      const updated = await api<EngineeringLinkDTO>(`/api/engineering/${link.id}`, {
        method: "PATCH",
        json: { bugStatus },
      });
      replaceLink(updated);
      toast.success(`Bug ${link.bugRef} marked ${BUG_STATUS_LABEL[bugStatus].toLowerCase()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the bug status.");
    }
  };

  const handlePrStateChange = async (pr: PrDTO, value: string) => {
    const next = value as PrState;
    try {
      const updated = await api<EngineeringLinkDTO>(`/api/pull-requests/${pr.id}`, {
        method: "PATCH",
        json: { state: next, note: "" },
      });
      replaceLink(updated);
      if (next === "MERGED") {
        toast.warning("Merge recorded as a fact only — it does not change the case resolution status.");
      } else {
        toast.success(`PR ${pr.repo}#${pr.prNumber} marked ${next}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the PR state.");
    }
  };

  if (load.status === "loading") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Engineering Bridge"
          description="Approved kits become engineering bugs after explicit handoff. Duplicate bugs are blocked by idempotency."
        />
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (load.status === "error") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Engineering Bridge"
          description="Approved kits become engineering bugs after explicit handoff. Duplicate bugs are blocked by idempotency."
        />
        <StatePanel
          state="error"
          title="Could not load engineering links"
          description={load.message}
          action={{ label: "Retry", onClick: reload }}
        />
      </div>
    );
  }

  const links = load.links;
  const filtered = linkFilter === "ALL" ? links : links.filter((l) => l.linkStatus === linkFilter);
  const withPrs = links.filter((l) => l.pullRequests.length > 0).length;
  const fixVersionSet = links.filter((l) => l.fixVersion !== null && l.fixVersion !== "").length;
  const stale = links.filter((l) => l.linkStatus === "STALE").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Engineering Bridge"
        description="Approved kits become engineering bugs after explicit handoff. Duplicate bugs are blocked by idempotency."
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="rb-link-status-filter" className="text-sm text-muted-foreground">
              Link status
            </Label>
            <Select value={linkFilter} onValueChange={(v) => setLinkFilter(v as LinkStatus | "ALL")}>
              <SelectTrigger id="rb-link-status-filter" className="min-h-10 w-52" aria-label="Filter by link status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All link statuses</SelectItem>
                {LINK_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {links.length === 0 ? (
        <StatePanel
          state="empty"
          title="No engineering handoffs yet"
          description="Approve a reproduction kit, then hand it off from the kit page."
          action={{ label: "Open Reproduction Kits", onClick: () => navigate("/kits") }}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Engineering bugs" value={links.length} icon={<Bug className="h-4 w-4" aria-hidden />} />
            <StatCard
              label="With PRs"
              value={withPrs}
              icon={<GitPullRequest className="h-4 w-4" aria-hidden />}
            />
            <StatCard label="Fix version set" value={fixVersionSet} icon={<Tag className="h-4 w-4" aria-hidden />} />
            <StatCard
              label="Stale"
              value={stale}
              icon={<TimerOff className="h-4 w-4" aria-hidden />}
              tone={stale > 0 ? "warning" : "default"}
            />
          </div>

          {filtered.length === 0 ? (
            <StatePanel
              state="empty"
              title="No links match this filter"
              description="No engineering links currently have the selected link status."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((link) => (
                <Card key={link.id}>
                  <CardContent className="space-y-4 p-6">
                    {/* Header row: bug ref + title + link status + bug status control */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="font-mono text-base font-semibold">{link.bugRef}</span>
                      <span className="text-sm font-medium">{link.bugTitle}</span>
                      <span className="ml-auto flex flex-wrap items-center gap-3">
                        <LinkStatusBadge status={link.linkStatus} />
                        <Select value={link.bugStatus} onValueChange={(v) => void handleBugStatusChange(link, v)}>
                          <SelectTrigger
                            className="min-h-10 w-[168px]"
                            aria-label={`Bug status for ${link.bugRef}`}
                          >
                            <SelectValue placeholder="Bug status" />
                          </SelectTrigger>
                          <SelectContent>
                            {BUG_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {BUG_STATUS_LABEL[s]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </span>
                    </div>

                    {/* Row 2: provenance */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                      <span>case</span>
                      <Button
                        variant="link"
                        className="h-auto min-h-0 p-0 text-sm"
                        onClick={() => navigate(`/intelligence/${link.caseId}`)}
                      >
                        {link.caseKey}
                      </Button>
                      <span aria-hidden>·</span>
                      <span>kit</span>
                      <KitStatusBadge status={link.kitStatus} />
                      <Button
                        variant="link"
                        className="h-auto min-h-0 p-0 text-sm"
                        onClick={() => navigate(`/kits/${link.kitId}`)}
                      >
                        View kit
                      </Button>
                      <span aria-hidden>·</span>
                      <span>created {rel(link.createdAt)}</span>
                    </div>

                    <Separator />

                    {/* Jira block — honest: null key means no Jira issue exists */}
                    {link.jiraIssueKey ? (
                      <div className="flex items-start gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
                        <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <span>
                          Jira issue{" "}
                          <span className="font-mono font-semibold">{link.jiraIssueKey}</span>
                          {rel(link.jiraLinkedAt) ? <> linked {rel(link.jiraLinkedAt)}</> : null}
                        </span>
                      </div>
                    ) : (
                      <StatePanel
                        state="disconnected"
                        compact
                        className="items-start text-left"
                        title="Jira not connected"
                        description="Jira integration is not connected — no Jira issue was created. This is an internal bug record."
                      />
                    )}

                    {/* Fix version */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <Label htmlFor={`fix-version-${link.id}`} className="shrink-0 text-sm">
                          Fix version
                        </Label>
                        <FixVersionInput key={`${link.id}:${link.fixVersion ?? ""}`} link={link} onCommitted={replaceLink} />
                      </div>
                      {link.fixVersion && (link.linkStatus === "FIX_VERSION_SET" || link.linkStatus === "VERIFIED") ? (
                        <InfoRow label="Recorded fix version" value={link.fixVersion} mono />
                      ) : null}
                    </div>

                    <Separator />

                    {/* Linked pull requests */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold">Linked pull requests</h3>
                        <RecordPrDialog link={link} onRecorded={reload} />
                      </div>

                      {link.pullRequests.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No pull requests recorded against this bug yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {link.pullRequests.map((pr) => (
                            <PrRow key={pr.id} pr={pr} onStateChange={handlePrStateChange} />
                          ))}
                        </div>
                      )}
                    </div>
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

// ── Fix version input (commit on Enter or blur) ────────────────

function FixVersionInput({
  link,
  onCommitted,
}: {
  link: EngineeringLinkDTO;
  onCommitted: (updated: EngineeringLinkDTO) => void;
}) {
  const [value, setValue] = useState(link.fixVersion ?? "");

  const commit = async () => {
    const next = value.trim().slice(0, 60);
    if (next === (link.fixVersion ?? "")) return;
    try {
      const updated = await api<EngineeringLinkDTO>(`/api/engineering/${link.id}`, {
        method: "PATCH",
        json: { fixVersion: next },
      });
      onCommitted(updated);
      toast.success(
        next
          ? `Fix version ${next} recorded for ${link.bugRef}`
          : `Fix version cleared for ${link.bugRef}`
      );
    } catch (err) {
      setValue(link.fixVersion ?? "");
      toast.error(err instanceof Error ? err.message : "Could not set the fix version.");
    }
  };

  return (
    <Input
      id={`fix-version-${link.id}`}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.target as HTMLInputElement).blur();
        }
      }}
      placeholder="e.g. 2024.7.2"
      className="min-h-10 max-w-56 font-mono"
      aria-label={`Fix version for ${link.bugRef}`}
    />
  );
}

// ── Single PR row ───────────────────────────────────────────────

function PrRow({
  pr,
  onStateChange,
}: {
  pr: PrDTO;
  onStateChange: (pr: PrDTO, value: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border/70 bg-muted/40 p-3">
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
        <Select value={pr.state} onValueChange={(v) => onStateChange(pr, v)}>
          <SelectTrigger
            className="min-h-10 w-[132px]"
            aria-label={`State for pull request ${pr.repo}#${pr.prNumber}`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="OPEN">OPEN</SelectItem>
            <SelectItem value="MERGED">MERGED</SelectItem>
            <SelectItem value="DECLINED">DECLINED</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {pr.note ? <p className="text-xs italic text-muted-foreground">{pr.note}</p> : null}
      <p className="text-xs text-muted-foreground">checked {rel(pr.checkedAt)}</p>
      {pr.state === "MERGED" ? (
        <p className="flex items-start gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-xs text-warning">
          <GitMerge className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>PR merge recorded as a fact only — it does NOT change the customer case&apos;s resolution status.</span>
        </p>
      ) : null}
    </div>
  );
}

// ── Record PR dialog ────────────────────────────────────────────

function RecordPrDialog({
  link,
  onRecorded,
}: {
  link: EngineeringLinkDTO;
  onRecorded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [repo, setRepo] = useState("");
  const [prNumber, setPrNumber] = useState("");
  const [title, setTitle] = useState("");
  const [prUrl, setPrUrl] = useState("");
  const [validation, setValidation] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setRepo("");
    setPrNumber("");
    setTitle("");
    setPrUrl("");
    setValidation(null);
  };

  const submit = async () => {
    const trimmedRepo = repo.trim();
    const num = Number(prNumber);
    if (!trimmedRepo) {
      setValidation("Repository is required.");
      return;
    }
    if (!prNumber.trim() || !Number.isInteger(num) || num < 1) {
      setValidation("PR number must be a whole number of at least 1.");
      return;
    }
    setValidation(null);
    setSubmitting(true);
    try {
      await api<EngineeringLinkDTO>(`/api/engineering/${link.id}/pull-requests`, {
        method: "POST",
        json: { repo: trimmedRepo, prNumber: num, title: title.trim(), prUrl: prUrl.trim() },
      });
      toast.success(`PR ${trimmedRepo}#${num} recorded against ${link.bugRef}`);
      setOpen(false);
      reset();
      onRecorded();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not record the pull request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button className="min-h-11">
          <GitPullRequest className="h-4 w-4" aria-hidden />
          Record PR
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record pull request</DialogTitle>
          <DialogDescription>
            Record a real pull request against {link.bugRef}. Entries are user-recorded facts — nothing is
            fetched or claimed automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`pr-repo-${link.id}`}>Repository *</Label>
            <Input
              id={`pr-repo-${link.id}`}
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="e.g. platform/web-app"
              className="min-h-10 font-mono"
              autoComplete="off"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`pr-number-${link.id}`}>PR number *</Label>
            <Input
              id={`pr-number-${link.id}`}
              type="number"
              min={1}
              step={1}
              value={prNumber}
              onChange={(e) => setPrNumber(e.target.value)}
              placeholder="e.g. 482"
              className="min-h-10 font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`pr-title-${link.id}`}>Title</Label>
            <Input
              id={`pr-title-${link.id}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Pull request title"
              className="min-h-10"
              autoComplete="off"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`pr-url-${link.id}`}>URL</Label>
            <Input
              id={`pr-url-${link.id}`}
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
              placeholder="https://bitbucket.org/workspace/repo/pull-requests/482"
              className="min-h-10 font-mono"
              autoComplete="off"
            />
          </div>
          {validation ? <p className="text-sm text-danger">{validation}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={() => setOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button className="min-h-11" onClick={() => void submit()} disabled={submitting}>
            {submitting ? "Recording…" : "Record pull request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

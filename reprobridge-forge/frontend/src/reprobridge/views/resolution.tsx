"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Resolution Tracking view.
// Honesty rules enforced here:
//   - A case is RESOLVED only when a human explicitly confirms it.
//     Merged PRs NEVER auto-resolve a customer case.
//   - Reopened cases mark their engineering link STALE.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { BadgeCheck, CheckCircle2, Clock, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { ResolutionDTO } from "@/lib/reprobridge/types";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonList, StatePanel } from "../state-panel";
import { CaseStatusBadge, PageHeader, ResolutionBadge, StatCard } from "../widgets";
import type { ViewProps } from "../use-hash-route";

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
  | { status: "ready"; items: ResolutionDTO[] };

// ═══════════════════════════════════════════════════════════════
// ResolutionView
// ═══════════════════════════════════════════════════════════════

export function ResolutionView({ navigate }: ViewProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoad({ status: "loading" });
    api<{ items: ResolutionDTO[] }>("/api/resolution")
      .then((res) => {
        if (!cancelled) setLoad({ status: "ready", items: res.items });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoad({
          status: "error",
          message: err instanceof Error ? err.message : "Unknown error while loading resolutions.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const requestConfirmation = async (r: ResolutionDTO) => {
    setBusyId(r.caseId);
    try {
      await api<ResolutionDTO>(`/api/resolution/${r.caseId}/action`, {
        method: "POST",
        json: { action: "request" },
      });
      toast.success(`Customer confirmation requested for ${r.caseKey}`);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not request confirmation.");
    } finally {
      setBusyId(null);
    }
  };

  if (load.status === "loading") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Resolution Tracking"
          description="A customer-reported case is RESOLVED only when a human explicitly confirms it — merged PRs never auto-resolve. Reopened cases mark their engineering link STALE."
        />
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (load.status === "error") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Resolution Tracking"
          description="A customer-reported case is RESOLVED only when a human explicitly confirms it — merged PRs never auto-resolve. Reopened cases mark their engineering link STALE."
        />
        <StatePanel
          state="error"
          title="Could not load resolutions"
          description={load.message}
          action={{ label: "Retry", onClick: reload }}
        />
      </div>
    );
  }

  const items = load.items;
  const requested = items.filter((r) => r.status === "REQUESTED").length;
  const confirmed = items.filter((r) => r.status === "CONFIRMED").length;
  const reopened = items.filter((r) => r.status === "REOPENED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resolution Tracking"
        description="A customer-reported case is RESOLVED only when a human explicitly confirms it — merged PRs never auto-resolve. Reopened cases mark their engineering link STALE."
      />

      {items.length === 0 ? (
        <StatePanel
          state="empty"
          title="No resolutions in flight"
          description="Hand off a kit and request verification to start tracking resolution."
          action={{ label: "Open Engineering Bridge", onClick: () => navigate("/bridge") }}
        />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <StatCard
              label="Requested"
              value={requested}
              tone="warning"
              icon={<Clock className="h-4 w-4" aria-hidden />}
            />
            <StatCard
              label="Confirmed"
              value={confirmed}
              tone="success"
              icon={<BadgeCheck className="h-4 w-4" aria-hidden />}
            />
            <StatCard
              label="Reopened"
              value={reopened}
              tone="danger"
              icon={<RotateCcw className="h-4 w-4" aria-hidden />}
            />
          </div>

          <div className="space-y-4">
            {items.map((r) => (
              <Card key={r.caseId}>
                <CardContent className="space-y-3 p-4">
                  {/* Header row */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="font-mono text-sm font-semibold">{r.caseKey}</span>
                    <span className="text-sm font-medium">{r.caseTitle}</span>
                    <span className="ml-auto flex flex-wrap items-center gap-2">
                      {r.bugRef ? (
                        <Badge
                          variant="outline"
                          className="border-primary/30 bg-primary/10 font-mono text-primary"
                        >
                          {r.bugRef}
                        </Badge>
                      ) : null}
                      <ResolutionBadge status={r.status} />
                      <CaseStatusBadge status={r.caseStatus} />
                    </span>
                  </div>

                  {/* Timestamps */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    {r.requestedAt ? <span>requested {rel(r.requestedAt)}</span> : null}
                    {r.requestedAt && r.confirmedAt ? <span aria-hidden>·</span> : null}
                    {r.confirmedAt ? <span>confirmed {rel(r.confirmedAt)}</span> : null}
                    {(r.requestedAt || r.confirmedAt) && r.reopenedAt ? <span aria-hidden>·</span> : null}
                    {r.reopenedAt ? <span>reopened {rel(r.reopenedAt)}</span> : null}
                    {!r.requestedAt && !r.confirmedAt && !r.reopenedAt ? (
                      <span>No verification activity yet.</span>
                    ) : null}
                  </div>

                  {/* CONFIRMED strip */}
                  {r.status === "CONFIRMED" ? (
                    <div className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
                      <p className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                        <span>Confirmed by {r.confirmedBy ?? "unknown"}</span>
                      </p>
                      {r.confirmationNote ? (
                        <p className="mt-1 pl-6 italic text-foreground/80">{r.confirmationNote}</p>
                      ) : null}
                    </div>
                  ) : null}

                  {/* REOPENED strip */}
                  {r.status === "REOPENED" ? (
                    <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
                      <p>{r.reopenReason || "Case was reopened — the engineering link was marked STALE."}</p>
                      <Button
                        variant="outline"
                        className="mt-2 min-h-11 border-warning/40 text-warning hover:bg-warning/10 hover:text-warning"
                        onClick={() => navigate(`/intelligence/${r.caseId}`)}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden />
                        Re-run analysis
                      </Button>
                    </div>
                  ) : null}

                  <Separator />

                  {/* Actions per status */}
                  <div className="flex flex-wrap items-center gap-3">
                    {r.status === "NOT_REQUESTED" ? (
                      r.caseStatus === "HANDED_OFF" ? (
                        <Button
                          className="min-h-11"
                          onClick={() => void requestConfirmation(r)}
                          disabled={busyId === r.caseId}
                        >
                          {busyId === r.caseId ? "Requesting…" : "Request customer confirmation"}
                        </Button>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Hand off the kit first to request verification.
                        </p>
                      )
                    ) : null}

                    {r.status === "REQUESTED" ? (
                      <>
                        <ConfirmResolutionDialog r={r} onConfirmed={reload} />
                        <ReopenDialog r={r} onReopened={reload} />
                      </>
                    ) : null}

                    {r.status === "CONFIRMED" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
                        <Lock className="h-3.5 w-3.5" aria-hidden />
                        Locked as resolved
                      </span>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── Confirm resolution dialog (the ONLY path to RESOLVED) ───────

function ConfirmResolutionDialog({
  r,
  onConfirmed,
}: {
  r: ResolutionDTO;
  onConfirmed: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirmedBy, setConfirmedBy] = useState("");
  const [note, setNote] = useState("");
  const [validation, setValidation] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setConfirmedBy("");
    setNote("");
    setValidation(null);
  };

  const submit = async () => {
    const by = confirmedBy.trim();
    if (!by) {
      setValidation("Confirmed by is required.");
      return;
    }
    setValidation(null);
    setSubmitting(true);
    try {
      await api<ResolutionDTO>(`/api/resolution/${r.caseId}/action`, {
        method: "POST",
        json: { action: "confirm", confirmedBy: by, note: note.trim() },
      });
      toast.success(`Resolution confirmed by ${by} — ${r.caseKey} is RESOLVED.`);
      setOpen(false);
      reset();
      onConfirmed();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not confirm the resolution.");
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
        <Button className="min-h-11 bg-success text-white hover:bg-success/90">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          Confirm resolved
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm {r.caseKey} as resolved</DialogTitle>
          <DialogDescription>
            A named human confirms the customer case is resolved. This record is attributable and final
            unless reopened.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`confirm-by-${r.caseId}`}>Confirmed by *</Label>
            <Input
              id={`confirm-by-${r.caseId}`}
              value={confirmedBy}
              onChange={(e) => setConfirmedBy(e.target.value)}
              placeholder="Full name of the person confirming"
              className="min-h-10"
              autoComplete="off"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`confirm-note-${r.caseId}`}>Note</Label>
            <Textarea
              id={`confirm-note-${r.caseId}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional context for this confirmation"
              rows={3}
            />
          </div>
          <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
            This is the ONLY path that sets the case to RESOLVED. Merged pull requests never resolve a
            customer case on their own.
          </p>
          {validation ? <p className="text-sm text-danger">{validation}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={() => setOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            className="min-h-11 bg-success text-white hover:bg-success/90"
            onClick={() => void submit()}
            disabled={submitting}
          >
            {submitting ? "Confirming…" : "Confirm resolved"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Reopen dialog (marks the engineering link STALE) ────────────

function ReopenDialog({ r, onReopened }: { r: ResolutionDTO; onReopened: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => setReason("");

  const submit = async () => {
    setSubmitting(true);
    try {
      await api<ResolutionDTO>(`/api/resolution/${r.caseId}/action`, {
        method: "POST",
        json: { action: "reopen", note: reason.trim() },
      });
      toast.warning(`${r.caseKey} reopened — its engineering link is marked STALE.`);
      setOpen(false);
      reset();
      onReopened();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not reopen the case.");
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
        <Button variant="outline" className="min-h-11 border-danger/40 text-danger hover:bg-danger/10 hover:text-danger">
          <RotateCcw className="h-4 w-4" aria-hidden />
          Reopen
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reopen {r.caseKey}</DialogTitle>
          <DialogDescription>
            Reopening marks the linked engineering record STALE and sends the case back for analysis.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`reopen-reason-${r.caseId}`}>Reason</Label>
            <Textarea
              id={`reopen-reason-${r.caseId}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this case being reopened?"
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={() => setOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            className="min-h-11"
            onClick={() => void submit()}
            disabled={submitting}
          >
            {submitting ? "Reopening…" : "Reopen case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

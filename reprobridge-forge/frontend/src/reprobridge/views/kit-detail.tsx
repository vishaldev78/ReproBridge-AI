"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Kit detail / editor. THE core module.
// Product rule enforced here and on the server: a step is valid
// iff (evidenceIds.length >= 1) XOR hypothesis. Approve is hard-
// gated on that rule; saving is versioned with an optimistic lock.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle, ArrowLeft, ArrowRightLeft, BadgeCheck, CheckCircle2, ChevronDown, ChevronUp,
  HelpCircle, Lock, Paperclip, Plus, Save, Send, Unplug, X, XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type {
  CaseDTO, CaseDetailDTO, EngineeringLinkDTO, EvidenceRefDTO, KitDTO, KitSections, KitStep,
} from "@/lib/reprobridge/types";
import { SkeletonList, StatePanel } from "../state-panel";
import {
  DataSourceBadge, EvidenceChip, KitStatusBadge, LinkStatusBadge, PageHeader, SeverityBadge,
} from "../widgets";
import type { ViewProps } from "../use-hash-route";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface HandoffResponse {
  link: EngineeringLinkDTO;
  jiraState: "CONNECTED" | "DISCONNECTED";
}

// Card ships with py-6/gap-6 — these explicit pt/pb utilities reliably win the cascade.
const COMPACT_CARD = "px-4 pt-4 pb-4";

const BANNER_TONES = {
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/30 bg-danger/10 text-danger",
} as const;

function stepIsGateValid(step: KitStep): boolean {
  return (step.evidenceIds.length >= 1) !== step.hypothesis;
}

function nextStepId(steps: KitStep[]): string {
  const max = steps.reduce((m, s) => {
    const n = Number.parseInt(s.id.replace(/^step_/, ""), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `step_${max + 1}`;
}

function relative(iso: string | null): string {
  if (!iso) return "";
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true });
  } catch {
    return "";
  }
}

function ToneBanner({ tone, icon, children }: { tone: keyof typeof BANNER_TONES; icon: ReactNode; children: ReactNode }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-md border px-3 py-2 text-sm", BANNER_TONES[tone])}>
      <span className="mt-0.5 shrink-0 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

function IconGhostButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

function LabeledTextarea({ id, label, value, onChange, rows = 2, disabled, placeholder }: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} rows={rows} value={value} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function StringListEditor({ title, hint, items, onChange, addLabel, placeholder, locked }: {
  title: string;
  hint?: ReactNode;
  items: string[];
  onChange: (next: string[]) => void;
  addLabel: string;
  placeholder: string;
  locked: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Label className="font-medium">{title}</Label>
        {hint}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={item}
                disabled={locked}
                placeholder={placeholder}
                aria-label={`${title} entry ${i + 1}`}
                className="h-11"
                onChange={(e) => onChange(items.map((it, j) => (j === i ? e.target.value : it)))}
              />
              <IconGhostButton
                label={`Remove ${title.toLowerCase()} entry ${i + 1}`}
                disabled={locked}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" aria-hidden />
              </IconGhostButton>
            </div>
          ))}
        </div>
      )}
      <Button variant="outline" className="min-h-[44px]" disabled={locked} onClick={() => onChange([...items, ""])}>
        <Plus className="h-4 w-4" aria-hidden />
        {addLabel}
      </Button>
    </div>
  );
}

function EvidenceAttachPopover({ evidence, attachedIds, onToggle, locked }: {
  evidence: EvidenceRefDTO[];
  attachedIds: string[];
  onToggle: (id: string) => void;
  locked: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="min-h-[44px]" disabled={locked}>
          <Paperclip className="h-4 w-4" aria-hidden />
          Attach evidence
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 space-y-2" align="start">
        <p className="text-xs font-medium text-muted-foreground">
          Anchored evidence for this case — click to attach or detach a quote.
        </p>
        {evidence.length === 0 ? (
          <p className="text-sm text-muted-foreground">No evidence quotes are anchored to this case.</p>
        ) : (
          <ScrollArea className="max-h-60">
            <div className="space-y-2 pr-3">
              {evidence.map((ev) => (
                <EvidenceChip key={ev.id} id={ev.id} quote={ev.quote} attached={attachedIds.includes(ev.id)} onAttach={onToggle} />
              ))}
            </div>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}

function StepCard({ step, index, total, evidence, gateError, locked, onPatch, onRemove, onMove }: {
  step: KitStep;
  index: number;
  total: number;
  evidence: EvidenceRefDTO[];
  gateError?: string;
  locked: boolean;
  onPatch: (patch: Partial<KitStep>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const valid = stepIsGateValid(step);
  const toggleEvidence = (id: string) => {
    onPatch({
      evidenceIds: step.evidenceIds.includes(id)
        ? step.evidenceIds.filter((e) => e !== id)
        : [...step.evidenceIds, id],
    });
  };

  return (
    <Card className={cn(COMPACT_CARD, !valid && "border-danger/60 bg-danger/5")}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Step {index + 1}</span>
          <Badge variant="outline" className="font-mono text-xs">{step.evidenceIds.length} evidence</Badge>
          {step.hypothesis ? (
            <Badge variant="outline" className="border-warning/40 bg-warning/10 text-xs text-warning">hypothesis</Badge>
          ) : null}
          {valid ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden /> : <XCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden />}
          <span className="flex-1" />
          <IconGhostButton label={`Move step ${index + 1} up`} disabled={locked || index === 0} onClick={() => onMove(-1)}>
            <ChevronUp className="h-4 w-4" aria-hidden />
          </IconGhostButton>
          <IconGhostButton label={`Move step ${index + 1} down`} disabled={locked || index === total - 1} onClick={() => onMove(1)}>
            <ChevronDown className="h-4 w-4" aria-hidden />
          </IconGhostButton>
          <IconGhostButton label={`Remove step ${index + 1}`} disabled={locked} onClick={onRemove}>
            <X className="h-4 w-4" aria-hidden />
          </IconGhostButton>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <LabeledTextarea
            id={`step-${step.id}-action`}
            label="Action"
            rows={2}
            value={step.action}
            disabled={locked}
            placeholder="What the tester does…"
            onChange={(next) => onPatch({ action: next })}
          />
          <LabeledTextarea
            id={`step-${step.id}-result`}
            label="Expected observation"
            rows={2}
            value={step.result}
            disabled={locked}
            placeholder="What should be observed…"
            onChange={(next) => onPatch({ result: next })}
          />
        </div>

        <div className="space-y-2">
          {step.evidenceIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {step.evidenceIds.map((id) => (
                <span key={id} className="inline-flex items-center gap-1.5 rounded-md border border-success/40 bg-success/5 px-2 py-1 text-xs">
                  <span className="font-mono font-semibold text-primary">{id}</span>
                  <button
                    type="button"
                    className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={locked}
                    aria-label={`Detach evidence ${id} from step ${index + 1}`}
                    onClick={() => toggleEvidence(id)}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          <EvidenceAttachPopover evidence={evidence} attachedIds={step.evidenceIds} onToggle={toggleEvidence} locked={locked} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor={`step-${step.id}-hyp`} className="text-sm">Mark as hypothesis</Label>
          <Switch
            id={`step-${step.id}-hyp`}
            checked={step.hypothesis}
            disabled={locked}
            className="cursor-pointer"
            onCheckedChange={(checked) => onPatch({ hypothesis: checked })}
          />
          <p className="w-full text-xs text-muted-foreground sm:w-auto sm:flex-1">
            A hypothesis step needs NO evidence and is honest about being an assumption; an evidence step must cite
            at least one quote.
          </p>
        </div>

        <p className={cn("text-xs", valid ? "text-muted-foreground" : "text-danger")}>
          {valid
            ? "Valid: this step cites evidence or is an explicit hypothesis."
            : "Invalid: needs evidence OR hypothesis (not both, not neither)."}
        </p>
        {gateError ? (
          <p className="flex items-start gap-1.5 text-xs text-danger">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{gateError}</span>
          </p>
        ) : null}
      </div>
    </Card>
  );
}

export function KitDetailView({ navigate, kitId }: ViewProps & { kitId?: string }) {
  const [detail, setDetail] = useState<CaseDetailDTO | null>(null);
  const [sections, setSections] = useState<KitSections | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  // Kit id the current `detail`/`sections` were loaded for — lets the editor
  // survive hash-route switches between kits without flashing an error panel.
  const [loadedForKitId, setLoadedForKitId] = useState<string | null>(null);
  const loadedForKitIdRef = useRef<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictMsg, setConflictMsg] = useState("");
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [handoff, setHandoff] = useState<HandoffResponse | null>(null);
  const [handoffOpen, setHandoffOpen] = useState(false);

  const kit = useMemo(() => {
    const active = loadedForKitId === kitId ? detail : null;
    return active?.kits.find((k) => k.id === kitId) ?? null;
  }, [detail, loadedForKitId, kitId]);
  const dirty = useMemo(
    () => !!kit && !!sections && JSON.stringify(sections) !== JSON.stringify(kit.sections),
    [kit, sections]
  );
  const locked = kit?.status === "APPROVED";
  const evidence = useMemo(() => {
    const active = loadedForKitId === kitId ? detail : null;
    return active?.analysis?.evidence ?? [];
  }, [detail, loadedForKitId, kitId]);

  const load = useCallback(
    async (opts?: { discardLocalEdits?: boolean }) => {
      // No synchronous setState before the first await: this is also invoked
      // directly from a mount effect (react-hooks/set-state-in-effect).
      if (!kitId) return;
      try {
        const list = await api<{ items: CaseDTO[] }>("/api/cases?pageSize=50");
        const caseRow = list.items.find((c) => c.kits.some((k) => k.id === kitId));
        if (!caseRow) throw new ApiError("NOT_FOUND", "This kit does not exist in the current workspace.");
        const d = await api<CaseDetailDTO>(`/api/cases/${caseRow.id}`);
        const k = d.kits.find((x) => x.id === kitId);
        if (!k) throw new ApiError("NOT_FOUND", "This kit does not exist in the current workspace.");
        const previouslyLoadedFor = loadedForKitIdRef.current;
        loadedForKitIdRef.current = kitId;
        setDetail(d);
        setLoadedForKitId(kitId);
        // Keep unsaved local edits only when reloading the same kit on purpose.
        setSections((prev) =>
          prev !== null && previouslyLoadedFor === kitId && !opts?.discardLocalEdits ? prev : k.sections
        );
        setPhase("ready");
      } catch (e) {
        if (e instanceof ApiError && e.code === "NOT_FOUND") setNotFound(true);
        setErrorMsg(e instanceof Error ? e.message : "Failed to load the kit.");
        setPhase("error");
      }
    },
    [kitId]
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave() {
    if (!kit || !sections) return;
    setSaving(true);
    try {
      const next = await api<KitDTO>(`/api/kits/${kit.id}`, {
        method: "PUT",
        json: { baseVersion: kit.version, note: saveNote.trim().slice(0, 500), sections },
      });
      toast.success(`Saved as v${next.version}`);
      setSaveNote("");
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.code === "STATE") {
        setConflictMsg(e.message);
        setConflictOpen(true);
      } else {
        toast.error(e instanceof ApiError ? e.message : "Save failed — please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflow(action: () => Promise<unknown>, successMessage: string): Promise<boolean> {
    setActing(true);
    try {
      await action();
      toast.success(successMessage);
      await load();
      return true;
    } catch (e) {
      if (e instanceof ApiError) {
        toast.error(e.message);
        if (e.code === "VALIDATION") await load();
      } else {
        toast.error("Action failed — please try again.");
      }
      return false;
    } finally {
      setActing(false);
    }
  }

  async function handleHandoff() {
    if (!kit) return;
    setActing(true);
    try {
      const res = await api<HandoffResponse>(`/api/kits/${kit.id}/handoff`, { method: "POST" });
      setHandoff(res);
      setHandoffOpen(true);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Handoff failed — please try again.");
    } finally {
      setActing(false);
    }
  }

  function patchSections(patch: Partial<KitSections>) {
    setSections((s) => (s ? { ...s, ...patch } : s));
  }

  function patchEnv(key: "browser" | "os" | "version" | "other", value: string) {
    setSections((s) => {
      if (!s) return s;
      const environment = { ...s.environment };
      environment[key] = value;
      return { ...s, environment };
    });
  }

  function patchStep(id: string, patch: Partial<KitStep>) {
    setSections((s) => (s ? { ...s, steps: s.steps.map((st) => (st.id === id ? { ...st, ...patch } : st)) } : s));
  }

  function addStep() {
    setSections((s) => {
      if (!s) return s;
      const id = nextStepId(s.steps);
      return { ...s, steps: [...s.steps, { id, action: "", result: "", evidenceIds: [], hypothesis: false }] };
    });
  }

  function removeStep(id: string) {
    setSections((s) => (s ? { ...s, steps: s.steps.filter((st) => st.id !== id) } : s));
  }

  function moveStep(id: string, dir: -1 | 1) {
    setSections((s) => {
      if (!s) return s;
      const steps = [...s.steps];
      const i = steps.findIndex((st) => st.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= steps.length) return s;
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...s, steps };
    });
  }

  const listHeader = (
    <PageHeader title="Reproduction Kit" description="Editable evidence-gated reproduction workspace with revision history." />
  );

  // `kit` is null while the matching case detail has not loaded yet (first
  // load, retry, or a hash-route switch to a different kit).
  const caseDetail = loadedForKitId === kitId ? detail : null;
  if (!kitId || !kit || !sections || !caseDetail) {
    return (
      <div className="space-y-6">
        {listHeader}
        {!kitId ? (
          <StatePanel
            state="error"
            title="No kit selected"
            description="Open a kit from the Reproduction Kits list to load its editor."
            action={{ label: "Back to kits", onClick: () => navigate("/kits") }}
          />
        ) : phase === "error" ? (
          <StatePanel
            state="error"
            title={notFound ? "Kit not found" : "Could not load kit"}
            description={errorMsg ?? undefined}
            action={{ label: "Back to kits", onClick: () => navigate("/kits") }}
            secondaryAction={{
              label: "Try again",
              onClick: () => {
                setPhase("loading");
                setErrorMsg(null);
                setNotFound(false);
                void load({ discardLocalEdits: true });
              },
            }}
          />
        ) : (
          <SkeletonList rows={6} />
        )}
      </div>
    );
  }

  const gateErrors = kit.validationErrors;
  const submitBlockedReason =
    kit.status === "APPROVED"
      ? "This kit is approved and locked."
      : kit.status === "IN_REVIEW"
        ? "Already in review — approve or reject it instead."
        : gateErrors.length > 0
          ? "Fix every evidence gate issue before submitting."
          : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reproduction Kit"
        description="Editable evidence-gated workspace. Saving creates a new version; approving locks it permanently."
        actions={
          <Button variant="outline" className="min-h-[44px]" onClick={() => navigate("/kits")}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to kits
          </Button>
        }
      />

      {/* ── Header card ── */}
      <Card className={COMPACT_CARD}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold">{kit.caseKey}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground">{kit.caseTitle}</span>
            <KitStatusBadge status={kit.status} />
            <Badge variant="outline" className="font-mono text-xs">v{kit.version}</Badge>
            <DataSourceBadge dataSource={caseDetail.dataSource} />
            <SeverityBadge severity={caseDetail.severity} />
          </div>
          {kit.status === "APPROVED" ? (
            <ToneBanner tone="success" icon={<Lock aria-hidden />}>
              Approved kit — immutable. Approved by {kit.approvedBy ?? "unknown"}
              {kit.approvedAt ? ` ${relative(kit.approvedAt)}` : ""}.
            </ToneBanner>
          ) : null}
          {kit.status === "REJECTED" ? (
            <ToneBanner tone="danger" icon={<AlertTriangle aria-hidden />}>
              Rejected{kit.rejectionReason ? `: ${kit.rejectionReason}` : "."} Edit and resubmit to send it back for
              review.
            </ToneBanner>
          ) : null}
          {kit.status === "IN_REVIEW" ? (
            <ToneBanner tone="warning" icon={<AlertTriangle aria-hidden />}>
              In review — edits will move it back to DRAFT.
            </ToneBanner>
          ) : null}
        </div>
      </Card>

      {/* ── Validation gate panel ── */}
      {kit.status !== "APPROVED" ? (
        gateErrors.length === 0 ? (
          <ToneBanner tone="success" icon={<CheckCircle2 aria-hidden />}>
            Evidence gate passed — every step cites evidence or is an explicit hypothesis.
          </ToneBanner>
        ) : (
          <Card className={cn(COMPACT_CARD, "border-danger/60 bg-danger/5")}>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-danger">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                <span>{gateErrors.length} evidence gate {gateErrors.length === 1 ? "issue" : "issues"}</span>
              </div>
              <ul className="space-y-2">
                {gateErrors.map((v, i) => (
                  <li key={i} className="flex flex-wrap items-start gap-2 text-sm">
                    <Badge variant="outline" className="shrink-0 border-danger/30 bg-danger/10 text-danger">{v.section}</Badge>
                    <span className="min-w-0 flex-1">{v.message}</span>
                    {v.stepId ? <span className="font-mono text-xs text-muted-foreground">{v.stepId}</span> : null}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Approve is impossible while any error remains.</p>
            </div>
          </Card>
        )
      ) : null}

      {/* ── Sections editor ── */}
      <Card className="px-6">
        <div className="space-y-6 py-6">
          <div>
            <h2 className="text-base font-semibold leading-none">Kit sections</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {locked
                ? "This kit is approved and read-only — every field below is immutable."
                : "Edit freely, then save to create a new version. Steps must pass the evidence gate before submit or approve."}
            </p>
          </div>

          <LabeledTextarea
            id="kit-summary"
            label="Summary"
            rows={2}
            value={sections.summary}
            disabled={locked}
            placeholder="One-paragraph summary of the bug and the reproduction approach…"
            onChange={(next) => patchSections({ summary: next })}
          />

          <div className="space-y-2">
            <Label>Environment</Label>
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                ["browser", "Browser"],
                ["os", "Operating system"],
                ["version", "Version"],
                ["other", "Other notes"],
              ] as const).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`env-${key}`} className="text-xs text-muted-foreground">{label}</Label>
                  <Input
                    id={`env-${key}`}
                    value={sections.environment[key]}
                    disabled={locked}
                    className="h-11"
                    onChange={(e) => patchEnv(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <StringListEditor
            title="Preconditions"
            items={sections.preconditions}
            onChange={(next) => patchSections({ preconditions: next })}
            addLabel="Add precondition"
            placeholder="e.g. Fresh browser profile, signed in as admin…"
            locked={locked}
          />

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="font-medium">Steps</Label>
                <p className="text-xs text-muted-foreground">A step is valid only if it cites evidence XOR is a marked hypothesis.</p>
              </div>
              <Button variant="outline" className="min-h-[44px]" disabled={locked} onClick={addStep}>
                <Plus className="h-4 w-4" aria-hidden />
                Add step
              </Button>
            </div>
            {sections.steps.length === 0 ? (
              <p className="text-sm text-muted-foreground">No steps yet — add the first reproduction step.</p>
            ) : (
              <div className="space-y-4">
                {sections.steps.map((step, i) => (
                  <StepCard
                    key={step.id}
                    step={step}
                    index={i}
                    total={sections.steps.length}
                    evidence={evidence}
                    gateError={gateErrors.find((v) => v.stepId === step.id)?.message}
                    locked={locked}
                    onPatch={(patch) => patchStep(step.id, patch)}
                    onRemove={() => removeStep(step.id)}
                    onMove={(dir) => moveStep(step.id, dir)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <LabeledTextarea
              id="kit-expected"
              label="Expected result"
              rows={3}
              value={sections.expected}
              disabled={locked}
              onChange={(next) => patchSections({ expected: next })}
            />
            <LabeledTextarea
              id="kit-actual"
              label="Actual result"
              rows={3}
              value={sections.actual}
              disabled={locked}
              onChange={(next) => patchSections({ actual: next })}
            />
          </div>

          <StringListEditor
            title="Error signatures"
            items={sections.errorSignatures}
            onChange={(next) => patchSections({ errorSignatures: next })}
            addLabel="Add error signature"
            placeholder="e.g. TypeError: cannot read properties of undefined…"
            locked={locked}
          />

          <StringListEditor
            title="Unknowns"
            hint={
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden />
                Anything not determinable from the ticket goes here — never invent facts.
              </span>
            }
            items={sections.unknowns}
            onChange={(next) => patchSections({ unknowns: next })}
            addLabel="Add unknown"
            placeholder="e.g. Cannot determine the tenant plan from the ticket…"
            locked={locked}
          />
        </div>
      </Card>

      {/* ── Evidence reference ── */}
      <Card className="px-6">
        <div className="space-y-3 py-6">
          <div>
            <h2 className="text-base font-semibold leading-none">Anchored evidence for this case</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Read-only source of truth. Attach these quotes to steps via the Attach evidence control.
            </p>
          </div>
          {evidence.length === 0 ? (
            <p className="text-sm text-muted-foreground">No evidence quotes are anchored to this case.</p>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {evidence.map((ev) => (
                <EvidenceChip key={ev.id} id={ev.id} quote={ev.quote} />
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ── Revision history ── */}
      <Card className="px-6">
        <Collapsible open={revisionsOpen} onOpenChange={setRevisionsOpen}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex min-h-[44px] w-full items-center justify-between gap-2 py-3 text-left text-sm font-semibold hover:text-foreground"
            >
              Revision history ({kit.revisions.length})
              <ChevronDown
                className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", revisionsOpen && "rotate-180")}
                aria-hidden
              />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="space-y-2 pb-4">
              {kit.revisions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No revisions recorded yet.</p>
              ) : (
                kit.revisions.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm">
                    <Badge variant="outline" className="font-mono text-xs">v{r.version}</Badge>
                    {r.author.toLowerCase() === "ai-draft" ? (
                      <Badge variant="secondary" className="text-xs">AI draft</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">You</Badge>
                    )}
                    <span className="min-w-0 flex-1 text-muted-foreground">{r.note || "No note"}</span>
                    <span className="text-xs text-muted-foreground">{relative(r.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* ── Sticky action bar ── */}
      <Card className={cn(COMPACT_CARD, "sticky bottom-0 z-20")}>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={saveNote}
            onChange={(e) => setSaveNote(e.target.value)}
            placeholder="What changed? (optional)"
            aria-label="Save note"
            disabled={locked || saving || acting}
            className="h-11 min-w-[180px] flex-1"
          />
          <Button className="min-h-[44px]" disabled={locked || !dirty || saving || acting} onClick={() => void handleSave()}>
            <Save className="h-4 w-4" aria-hidden />
            Save changes
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={submitBlockedReason ? 0 : -1} className="inline-flex">
                <Button
                  variant="secondary"
                  className="min-h-[44px]"
                  disabled={!!submitBlockedReason || saving || acting}
                  onClick={() =>
                    void runWorkflow(
                      () => api<KitDTO>(`/api/kits/${kit.id}/submit`, { method: "POST" }),
                      "Kit submitted for review"
                    )
                  }
                >
                  <Send className="h-4 w-4" aria-hidden />
                  Submit for review
                </Button>
              </span>
            </TooltipTrigger>
            {submitBlockedReason ? <TooltipContent>{submitBlockedReason}</TooltipContent> : null}
          </Tooltip>

          {kit.status === "IN_REVIEW" ? (
            <>
              <Button className="min-h-[44px]" disabled={saving || acting} onClick={() => setApproveOpen(true)}>
                <BadgeCheck className="h-4 w-4" aria-hidden />
                Approve kit
              </Button>
              <Button
                variant="outline"
                className="min-h-[44px] border-danger/40 text-danger hover:bg-danger/10 hover:text-danger"
                disabled={saving || acting}
                onClick={() => {
                  setRejectReason("");
                  setRejectOpen(true);
                }}
              >
                <XCircle className="h-4 w-4" aria-hidden />
                Reject
              </Button>
            </>
          ) : null}

          {kit.status === "APPROVED" ? (
            <Button className="min-h-[44px]" disabled={saving || acting} onClick={() => void handleHandoff()}>
              <ArrowRightLeft className="h-4 w-4" aria-hidden />
              Hand off to engineering
            </Button>
          ) : null}
        </div>
      </Card>

      {/* ── Approve confirmation ── */}
      <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this kit?</AlertDialogTitle>
            <AlertDialogDescription>
              Approving locks this kit permanently. Every step must pass the evidence gate. If the gate fails on the
              server, the kit stays in review and the errors are shown.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={acting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={acting}
              onClick={() =>
                void runWorkflow(
                  () => api<KitDTO>(`/api/kits/${kit.id}/approve`, { method: "POST" }),
                  "Kit approved — ready for engineering handoff"
                )
              }
            >
              Approve kit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Reject with reason ── */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this kit</DialogTitle>
            <DialogDescription>The kit moves back to DRAFT and your reason is recorded in its history.</DialogDescription>
          </DialogHeader>
          <LabeledTextarea
            id="reject-reason"
            label="Reason (required)"
            rows={3}
            value={rejectReason}
            placeholder="Explain what must change before this kit can be approved…"
            onChange={setRejectReason}
          />
          <DialogFooter>
            <Button variant="outline" disabled={acting} onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={acting || rejectReason.trim().length < 3}
              onClick={() => {
                const reason = rejectReason.trim().slice(0, 500);
                void runWorkflow(
                  () => api<KitDTO>(`/api/kits/${kit.id}/reject`, { method: "POST", json: { reason } }),
                  "Kit rejected — moved back to draft"
                ).then((ok) => {
                  if (ok) setRejectOpen(false);
                });
              }}
            >
              Reject kit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Handoff result ── */}
      <Dialog open={handoffOpen} onOpenChange={setHandoffOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Handoff complete</DialogTitle>
            <DialogDescription>The kit was handed off to engineering. Track progress in the Engineering Bridge.</DialogDescription>
          </DialogHeader>
          {handoff ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Bug ref</span>
                <span className="font-mono font-semibold">{handoff.link.bugRef}</span>
                {handoff.link.jiraIssueKey ? (
                  <Badge variant="outline" className="font-mono text-xs">{handoff.link.jiraIssueKey}</Badge>
                ) : null}
                <LinkStatusBadge status={handoff.link.linkStatus} />
              </div>
              {handoff.link.jiraIssueKey === null || handoff.jiraState === "DISCONNECTED" ? (
                <ToneBanner tone="warning" icon={<Unplug aria-hidden />}>
                  Jira integration is not connected — no Jira issue was written. jiraIssueKey is intentionally null;
                  connect Jira in Settings to create real issues.
                </ToneBanner>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setHandoffOpen(false)}>Close</Button>
            <Button
              onClick={() => {
                setHandoffOpen(false);
                navigate("/bridge");
              }}
            >
              <ArrowRightLeft className="h-4 w-4" aria-hidden />
              Open Engineering Bridge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Version conflict ── */}
      <AlertDialog open={conflictOpen} onOpenChange={setConflictOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Version conflict</AlertDialogTitle>
            <AlertDialogDescription>{conflictMsg}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my edits</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setErrorMsg(null);
                setNotFound(false);
                void load({ discardLocalEdits: true });
              }}
            >
              Reload latest
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

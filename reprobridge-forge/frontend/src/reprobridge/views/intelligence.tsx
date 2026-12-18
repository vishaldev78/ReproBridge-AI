"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Ticket Intelligence
// Evidence-backed analysis of a single support case: facts vs
// hypotheses separated, redaction-aware, duplicate signals with
// human confirmation. Every claim stays anchored to evidence.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, Copy, FileText, FlaskConical, Inbox, Loader2, Network, Quote, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { AnalysisDTO, CaseDTO, CaseDetailDTO, DuplicateCandidateDTO, EvidenceRefDTO, ExtractedFact, Hypothesis, KitDTO, RelatedWorkResultDTO } from "@/lib/reprobridge/types";
import { PageHeader, CaseStatusBadge, DataSourceBadge, SeverityBadge, EvidenceChip, InfoRow, ScoreBar, EmptyHint } from "../widgets";
import { StatePanel, SkeletonList } from "../state-panel";
import type { ViewProps } from "../use-hash-route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type CaseListResponse = { items: CaseDTO[]; total: number; page: number; pageSize: number };

// date-fns format() throws RangeError on Invalid Date — never let a
// transport anomaly blank the whole screen (honest states only).
function safeDateLabel(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : format(d, "MMM d, yyyy HH:mm");
}
type AnalyzeResponse = { analysis: AnalysisDTO & { evidence: EvidenceRefDTO[] }; redactionFindings: { type: string; count: number }[] };
type DuplicatesResponse = { candidates: DuplicateCandidateDTO[] };

const ENV_KEYS: { key: string; label: string }[] = [
  { key: "browser", label: "Browser" },
  { key: "os", label: "OS" },
  { key: "version", label: "Version" },
  { key: "other", label: "Other" },
];

export function IntelligenceView({ navigate, caseId }: ViewProps & { caseId?: string }) {
  if (!caseId) return <CasePicker navigate={navigate} />;
  return <CaseIntelligence navigate={navigate} caseId={caseId} />;
}

// ── Case picker (no caseId in route) ────────────────────────────

function CasePicker({ navigate }: ViewProps) {
  const [items, setItems] = useState<CaseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<CaseListResponse>("/api/cases?pageSize=8");
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError("INTERNAL", "Unexpected error while loading cases."));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load, reload]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ticket Intelligence"
        description="Structured, evidence-backed extraction from support tickets. Pick a case to inspect its analysis."
      />
      <Card className="border-border/70">
        <CardContent className="space-y-4 p-6">
          <p className="text-sm font-semibold">Pick a case to inspect</p>
          {error ? (
            <StatePanel
              state="error"
              title="Could not load cases"
              description={error.message}
              action={error.retryable ? { label: "Retry", onClick: () => setReload((r) => r + 1) } : undefined}
            />
          ) : loading ? (
            <SkeletonList rows={4} />
          ) : items.length === 0 ? (
            <EmptyHint>No cases yet — create one from the Support Inbox.</EmptyHint>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-md border border-border">
              {items.map((c) => (
                <button
                  key={c.id} type="button" onClick={() => navigate(`/intelligence/${c.id}`)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/60"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 font-mono text-sm font-semibold">{c.key}</span>
                    <span className="truncate text-sm">{c.title}</span>
                  </span>
                  <CaseStatusBadge status={c.status} />
                </button>
              ))}
            </div>
          )}
          <Button variant="outline" onClick={() => navigate("/inbox")}>
            <Inbox aria-hidden /> Open Support Inbox
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Single-case intelligence ────────────────────────────────────

function CaseIntelligence({ navigate, caseId }: ViewProps & { caseId: string }) {
  const [detail, setDetail] = useState<CaseDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reload, setReload] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<DuplicateCandidateDTO[]>([]);
  // Real error from the last analyze attempt — surfaced on the FAILED
  // banner so setup problems (provider/key) are actionable in place.
  const [lastAnalyzeError, setLastAnalyzeError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<CaseDetailDTO>(`/api/cases/${caseId}`);
      setDetail(d);
      setCandidates(Array.isArray(d.duplicates) ? d.duplicates : []);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError("INTERNAL", "Unexpected error while loading the case."));
    } finally { setLoading(false); }
  }, [caseId]);

  // Reset stale state when navigating between cases.
  useEffect(() => { setDetail(null); setError(null); setCandidates([]); }, [caseId]);
  useEffect(() => { void load(); }, [load, reload]);

  const refresh = useCallback(() => setReload((r) => r + 1), []);
  const analysis = detail?.analysis ?? null;

  async function runAnalysis() {
    setAnalyzing(true);
    setLastAnalyzeError("");
    try {
      const res = await api<AnalyzeResponse>(`/api/cases/${caseId}/analyze`, { json: {} });
      if (res.analysis.status === "PARTIAL") toast.warning("Analysis complete with gaps — see missing fields");
      else if (res.analysis.status === "FAILED") toast.error("Analysis failed — see the banner below");
      else toast.success("Analysis complete");
      refresh();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Analysis failed.";
      setLastAnalyzeError(msg);
      toast.error(msg);
    } finally { setAnalyzing(false); }
  }

  async function draftKit() {
    if (!analysis || analysis.status === "FAILED") return;
    setDrafting(true);
    try {
      const kit = await api<KitDTO>(`/api/cases/${caseId}/kits`, { json: {} });
      toast.success("Kit draft created — review every step's evidence");
      navigate(`/kits/${kit.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not draft a reproduction kit.");
    } finally { setDrafting(false); }
  }

  async function scanDuplicates() {
    setScanning(true);
    try {
      const res = await api<DuplicatesResponse>(`/api/cases/${caseId}/duplicates`, { json: {} });
      setCandidates(res.candidates);
      if (res.candidates.length === 0) toast.info("Scan finished — no similar cases above threshold");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Duplicate scan failed.");
    } finally { setScanning(false); }
  }

  async function confirmDuplicate(candidateId: string) {
    setConfirmingId(candidateId);
    try {
      await api<DuplicateCandidateDTO>(`/api/duplicates/${candidateId}/confirm`, { json: { confirmed: true } });
      toast.success("Marked as duplicate — case closed as duplicate");
      refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not confirm the duplicate.");
    } finally { setConfirmingId(null); }
  }

  if (loading && !detail) {
    return (
      <div className="space-y-6">
        <PageHeader title="Ticket Intelligence" description="Loading the case…" />
        <SkeletonList rows={6} />
      </div>
    );
  }

  if (error && !detail) {
    return error.code === "NOT_FOUND" ? (
      <StatePanel
        state="error"
        title="Case not found"
        description="This case does not exist or was deleted."
        action={{ label: "Back to Support Inbox", onClick: () => navigate("/inbox") }}
      />
    ) : (
      <StatePanel
        state="error"
        title="Could not load the case"
        description={error.message}
        action={error.retryable ? { label: "Retry", onClick: refresh } : undefined}
      />
    );
  }

  if (!detail) return null;

  const canDraft = analysis !== null && analysis.status !== "FAILED";

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-6">
        {/* 1. Header */}
        <Card className="border-border/70">
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 space-y-2">
                <p className="font-mono text-sm font-semibold text-muted-foreground">{detail.key}</p>
                <h1 className="text-lg font-semibold leading-snug md:text-xl">{detail.title}</h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <CaseStatusBadge status={detail.status} />
                  <SeverityBadge severity={detail.severity} />
                  <DataSourceBadge dataSource={detail.dataSource} />
                  <span>{detail.customer || "Unknown customer"}</span>
                  <span aria-hidden>·</span>
                  <span>{[detail.product, detail.productVersion].filter(Boolean).join(" ") || "No product info"}</span>
                  <span aria-hidden>·</span>
                  <span>created {safeDateLabel(detail.createdAt)}</span>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <Button onClick={() => void runAnalysis()} disabled={analyzing}>
                  {analyzing ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
                  {analyzing ? "Analyzing… (real LLM call)" : analysis ? "Re-run analysis" : "Run AI analysis"}
                </Button>
                <Button variant="outline" onClick={() => void draftKit()} disabled={!canDraft || drafting}>
                  {drafting ? <Loader2 className="animate-spin" aria-hidden /> : <FlaskConical aria-hidden />}
                  Draft reproduction kit
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Analysis status banner */}
        {analysis?.status === "FAILED" ? (
          <StatePanel
            state="error"
            title="Analysis failed"
            description="The last analysis attempt did not produce a usable result. Nothing below is evidence-backed until a run succeeds."
            details={
              <div className="space-y-2.5">
                {lastAnalyzeError ? (
                  <p className="max-w-xl text-left font-mono text-xs leading-relaxed">{lastAnalyzeError}</p>
                ) : Number.isFinite(analysis.llmMeta?.latencyMs) ? (
                  <p className="font-mono text-xs">
                    last attempt: llm latency {analysis.llmMeta.latencyMs}ms · retried: {analysis.llmMeta.retried ? "yes" : "no"}
                  </p>
                ) : null}
                {lastAnalyzeError.toLowerCase().includes("provider") ? (
                  <Button variant="outline" size="sm" className="min-h-[36px]" onClick={() => navigate("/settings")}>
                    <Settings2 className="h-4 w-4" aria-hidden />
                    Open Settings → AI engine
                  </Button>
                ) : null}
              </div>
            }
            action={{ label: "Retry analysis", onClick: () => void runAnalysis(), disabled: analyzing }}
          />
        ) : null}
        {analysis?.status === "PARTIAL" ? (
          <StatePanel
            state="partial"
            compact
            title="Partial analysis — honest gaps"
            description="The AI could not determine everything from the ticket. Missing fields:"
            details={
              <div className="flex flex-wrap justify-center gap-1.5">
                {analysis.missingFields.map((f) => <Badge key={f} variant="outline">{f}</Badge>)}
              </div>
            }
          />
        ) : null}

        {/* 3. Redaction */}
        <RedactionCard detail={detail} />

        {/* 4. Facts */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Facts — extracted with evidence</h2>
          {analysis ? (
            analysis.facts.length === 0 ? (
              <Card className="border-border/70">
                <CardContent className="p-4"><EmptyHint>No facts were extracted from this ticket.</EmptyHint></CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {analysis.facts.map((fact, i) => (
                  <FactCard key={`${fact.field}-${i}`} fact={fact} evidence={analysis.evidence} />
                ))}
              </div>
            )
          ) : (
            <Card className="border-border/70">
              <CardContent className="p-4"><EmptyHint>No analysis yet — run AI analysis to extract evidence-backed facts.</EmptyHint></CardContent>
            </Card>
          )}
        </section>

        {/* 5. Hypotheses */}
        <HypothesesCard hypotheses={analysis?.hypotheses ?? []} hasAnalysis={analysis !== null} />

        {/* 6. Error signatures + environment */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-border/70">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-sm font-semibold">Error signatures</h2>
              {analysis && analysis.errorSignatures.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {analysis.errorSignatures.map((sig) => <Badge key={sig} variant="outline" className="font-mono text-xs">{sig}</Badge>)}
                </div>
              ) : (
                <EmptyHint>{analysis ? "No error signatures detected." : "Available after analysis."}</EmptyHint>
              )}
            </CardContent>
          </Card>
          <Card className="border-border/70">
            <CardContent className="space-y-1 p-4">
              <h2 className="text-sm font-semibold">Environment</h2>
              {ENV_KEYS.map(({ key, label }) => {
                const v = analysis?.environment?.[key] ?? "";
                return <InfoRow key={key} label={label} value={v ? v : <span className="font-normal italic text-muted-foreground">unknown</span>} />;
              })}
            </CardContent>
          </Card>
        </div>

        {/* 7. Duplicate intelligence */}
        <Card className="border-border/70">
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Copy className="h-4 w-4 text-muted-foreground" aria-hidden />
                  <h2 className="text-sm font-semibold">Duplicate intelligence</h2>
                </div>
                <p className="max-w-2xl text-xs text-muted-foreground">
                  Scores are deterministic ranking signals (token overlap, error signature, environment,
                  version distance, component) — never proof. A human confirms.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void scanDuplicates()} disabled={scanning}>
                {scanning ? <Loader2 className="animate-spin" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {scanning ? "Scanning…" : "Scan for similar bugs"}
              </Button>
            </div>
            {candidates.length === 0 ? (
              <EmptyHint>No similar cases above threshold.</EmptyHint>
            ) : (
              <ul className="space-y-3">
                {candidates.map((c) => (
                  <li key={c.id} className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{c.similarCaseKey}</span>
                        <span className="truncate text-sm text-muted-foreground">{c.similarCaseTitle}</span>
                        <CaseStatusBadge status={c.similarCaseStatus} />
                      </div>
                      <div className="flex items-center gap-2">
                        <ScoreBar value={c.score} />
                        {c.confirmed ? (
                          <Badge variant="outline" className="border-success/40 text-success">Confirmed</Badge>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => void confirmDuplicate(c.id)} disabled={confirmingId !== null}>
                            {confirmingId === c.id ? <Loader2 className="animate-spin" aria-hidden /> : null}
                            Confirm duplicate
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="grid max-w-md grid-cols-5 gap-2 font-mono text-[10px] text-muted-foreground">
                      {([
                        ["tok", c.signals.tokenJaccard],
                        ["err", c.signals.errorSignature],
                        ["env", c.signals.envOverlap],
                        ["ver", c.signals.versionDistance],
                        ["comp", c.signals.componentMatch],
                      ] as const).map(([label, v]) => (
                        <div key={label}>
                          <div>{label}</div>
                          <div className="tabular-nums">{v.toFixed(2)}</div>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 7b. Related work — Teamwork Graph (bonus, schema-gated) */}
        <RelatedWorkCard caseKey={detail.key} product={detail.product || ""} />

        {/* 8. Evidence panel */}
        <Card className="border-border/70">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Quote className="h-4 w-4 text-muted-foreground" aria-hidden />
              <h2 className="text-sm font-semibold">Evidence panel</h2>
              <Badge variant="outline" className="text-xs tabular-nums">{analysis?.evidence.length ?? 0}</Badge>
            </div>
            {!analysis ? (
              <EmptyHint>No analysis yet — evidence appears after the first AI run.</EmptyHint>
            ) : analysis.evidence.length === 0 ? (
              <EmptyHint>No evidence recorded for this analysis.</EmptyHint>
            ) : (
              <div className="space-y-2">
                {analysis.evidence.map((ev) => (
                  <div key={ev.id} className="space-y-1">
                    <EvidenceChip id={ev.id} quote={ev.quote} />
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {ev.charStart >= 0
                        ? `@${ev.charStart}–${ev.charEnd} · ${ev.sourceType}`
                        : <Badge variant="outline" className="text-[10px]">unanchored</Badge>}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}

// ── Related work via the Teamwork Graph (bonus, honest states) ──

function RelatedWorkCard({ caseKey, product }: { caseKey: string; product: string }) {
  const [result, setResult] = useState<RelatedWorkResultDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ caseKey, ...(product ? { product } : {}) });
      const res = await api<RelatedWorkResultDTO>(`/api/teamwork/related?${params.toString()}`);
      setResult(res);
    } catch {
      setResult({ ok: false, items: [], note: "Related-work request failed — enrichment stays off, nothing fabricated." });
    } finally {
      setLoading(false);
    }
  }, [caseKey, product]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="border-border/70">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-muted-foreground" aria-hidden />
              <h2 className="text-sm font-semibold">Related work — Teamwork Graph</h2>
              <Badge variant="outline" className="text-[10px]">bonus</Badge>
            </div>
            <p className="max-w-2xl text-xs text-muted-foreground">
              Context from Atlassian&apos;s Teamwork Graph. Queries are built only from the
              live schema the endpoint itself reported (GraphQL introspection) — never guessed.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" aria-hidden /> : <Network className="h-4 w-4" aria-hidden />}
            Refresh
          </Button>
        </div>
        {loading && !result ? (
          <SkeletonList rows={2} />
        ) : !result ? null : !result.ok ? (
          <EmptyHint>{result.note ?? "Teamwork Graph enrichment is not available — stays off, nothing fabricated."}</EmptyHint>
        ) : result.items.length === 0 ? (
          <EmptyHint>{result.note ?? "No related work items returned for this case."}</EmptyHint>
        ) : (
          <ul className="space-y-2">
            {result.items.map((item) => (
              <li key={`${item.type}:${item.key}`} className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
                <span className="font-mono text-xs font-semibold">{item.key}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                <Badge variant="outline" className="text-[10px]">{item.type}</Badge>
                {item.status ? <Badge variant="outline" className="text-[10px]">{item.status}</Badge> : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// ── Redaction card with evidence-highlighted ticket text ────────

function RedactionCard({ detail }: { detail: CaseDetailDTO }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="border-border/70">
      <CardContent className="p-4">
        <Collapsible open={open} onOpenChange={setOpen}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
              <h2 className="text-sm font-semibold">PII / secret redaction</h2>
            </div>
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4" aria-hidden />
                View redacted ticket
                <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
              </Button>
            </CollapsibleTrigger>
          </div>
          <div className="mt-3 space-y-2">
            <InfoRow label="Items redacted" value={<span className="font-mono tabular-nums">{detail.redactionCount}</span>} />
            <p className="text-xs text-muted-foreground">
              Redaction runs before the AI sees anything. Verified evidence quotes below are anchored to
              the redacted text.
            </p>
          </div>
          <CollapsibleContent className="mt-3">
            {detail.analysis ? (
              <>
                <ScrollArea className="w-full rounded-md border border-border bg-muted/30 [&>[data-slot=scroll-area-viewport]]:max-h-72">
                  <div className="whitespace-pre-wrap p-3 font-mono text-xs">
                    {renderAnchoredText(detail.redactedText, detail.analysis.evidence)}
                  </div>
                </ScrollArea>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Highlighted ranges are evidence anchors; the small EV ids link highlights to the evidence panel.
                </p>
              </>
            ) : (
              <EmptyHint>Run the analysis to see evidence anchors on the redacted ticket.</EmptyHint>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

function renderAnchoredText(text: string, evidence: EvidenceRefDTO[]): ReactNode[] {
  const anchored = evidence
    .filter((ev) => ev.charStart >= 0 && ev.charEnd > ev.charStart && ev.charStart < text.length)
    .sort((a, b) => a.charStart - b.charStart);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const ev of anchored) {
    if (ev.charStart < cursor) continue; // skip overlapping anchors
    const end = Math.min(ev.charEnd, text.length);
    if (ev.charStart > cursor) nodes.push(<span key={`t-${cursor}`}>{text.slice(cursor, ev.charStart)}</span>);
    nodes.push(
      <mark key={ev.id} className="evidence-mark">
        <EvidenceAnchorMark id={ev.id} />
        {text.slice(ev.charStart, end)}
      </mark>
    );
    cursor = end;
  }
  if (cursor < text.length) nodes.push(<span key={`t-${cursor}`}>{text.slice(cursor)}</span>);
  return nodes;
}

function EvidenceAnchorMark({ id }: { id: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <sup className="mr-0.5 cursor-help font-mono text-[9px] font-semibold text-primary">{id}</sup>
      </TooltipTrigger>
      <TooltipContent className="font-mono text-[10px]">Evidence anchor {id}</TooltipContent>
    </Tooltip>
  );
}

// ── Facts / hypotheses ──────────────────────────────────────────

function FactCard({ fact, evidence }: { fact: ExtractedFact; evidence: EvidenceRefDTO[] }) {
  return (
    <Card className="border-border/70">
      <CardContent className="space-y-2 p-4">
        <Badge variant="outline" className="font-mono text-[10px] uppercase">{fact.field}</Badge>
        <p className="text-sm font-medium leading-snug">
          {fact.value || <span className="font-normal italic text-muted-foreground">empty</span>}
        </p>
        {fact.evidence.length === 0 ? (
          <p className="flex items-center gap-1.5 text-xs text-danger">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
            no verbatim quote found
          </p>
        ) : (
          <div className="space-y-1.5">
            {fact.evidence.map((q, i) => {
              const evId = evidence.find((ev) => ev.quote === q.quote)?.id ?? "EV-?";
              return (
                <div key={`${evId}-${i}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <EvidenceChip id={evId} quote={q.quote} />
                  </div>
                  {q.verified ? <Badge variant="outline" className="mt-1 shrink-0 border-success/40 text-success">verbatim</Badge> : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HypothesesCard({ hypotheses, hasAnalysis }: { hypotheses: Hypothesis[]; hasAnalysis: boolean }) {
  return (
    <Card className="border-warning/50 bg-warning/5">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
          <h2 className="text-sm font-semibold">Hypotheses — NOT confirmed facts</h2>
        </div>
        {hypotheses.length === 0 ? (
          <EmptyHint>{hasAnalysis ? "No hypotheses recorded." : "Available after analysis."}</EmptyHint>
        ) : (
          <ul className="space-y-3">
            {hypotheses.map((h, i) => (
              <li key={`${h.claim}-${i}`} className="space-y-1 border-l-2 border-warning/40 pl-3">
                <p className="text-sm font-medium leading-snug">{h.claim}</p>
                <p className="text-xs text-muted-foreground">{h.reason}</p>
                <Badge variant="outline" className="text-xs">Need: {h.needsInfo}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

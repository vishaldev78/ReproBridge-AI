"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Support Inbox
// Live, filterable list of customer-reported cases. Create a case,
// then Ticket Intelligence extracts evidence-backed facts.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, MoreVertical, Plus, ScanSearch, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import { CASE_STATUSES, SEVERITIES } from "@/lib/reprobridge/types";
import type { CaseDTO, Severity } from "@/lib/reprobridge/types";
import { PageHeader, CaseStatusBadge, DataSourceBadge, SeverityBadge } from "../widgets";
import { StatePanel, SkeletonList } from "../state-panel";
import type { ViewProps } from "../use-hash-route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PAGE_SIZE = 20;

interface CaseListResponse {
  items: CaseDTO[];
  total: number;
  page: number;
  pageSize: number;
}

const ANALYSIS_CHIP: Record<"COMPLETE" | "PARTIAL" | "FAILED", { tone: string; label: string }> = {
  COMPLETE: { tone: "border-success/40 bg-success/10 text-success", label: "analysis complete" },
  PARTIAL: { tone: "border-warning/40 bg-warning/10 text-warning", label: "analysis partial" },
  FAILED: { tone: "border-danger/40 bg-danger/10 text-danger", label: "analysis failed" },
};

function AnalysisChip({ status }: { status: "COMPLETE" | "PARTIAL" | "FAILED" }) {
  return <Badge variant="outline" className={ANALYSIS_CHIP[status].tone}>{ANALYSIS_CHIP[status].label}</Badge>;
}

export function InboxView({ navigate }: ViewProps) {
  const [items, setItems] = useState<CaseDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reload, setReload] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");
  const [dataSource, setDataSource] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CaseDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Debounced search: any filter change resets pagination to page 1.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (query) params.set("query", query);
      if (status !== "ALL") params.set("status", status);
      if (severity !== "ALL") params.set("severity", severity);
      if (dataSource !== "ALL") params.set("dataSource", dataSource);
      const res = await api<CaseListResponse>(`/api/cases?${params.toString()}`);
      setItems(res.items);
      setTotal(res.total);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError("INTERNAL", "Unexpected error while loading cases."));
    } finally {
      setLoading(false);
    }
  }, [query, status, severity, dataSource, page]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  const refresh = useCallback(() => setReload((r) => r + 1), []);

  async function seedDemo() {
    setSeeding(true);
    try {
      await api("/api/demo", { json: { action: "seed" } });
      toast.success("Demo workspace seeded — synthetic tickets are clearly labeled");
      refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to seed demo tickets.");
    } finally {
      setSeeding(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/api/cases/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(`Case ${deleteTarget.key} deleted`);
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete the case.");
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const filtersActive = Boolean(query) || status !== "ALL" || severity !== "ALL" || dataSource !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Inbox"
        description="Customer-reported cases. Create a case, then let Ticket Intelligence extract evidence-backed facts."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden /> New support case
          </Button>
        }
      />

      {/* Filter bar */}
      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search key, title, customer…"
            aria-label="Search cases"
            className="md:max-w-xs"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:flex md:flex-1 md:justify-end">
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger aria-label="Filter by status" className="md:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {CASE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replaceAll("_", " ")}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={severity} onValueChange={(v) => { setSeverity(v); setPage(1); }}>
              <SelectTrigger aria-label="Filter by severity" className="md:w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All severities</SelectItem>
                {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={dataSource} onValueChange={(v) => { setDataSource(v); setPage(1); }}>
              <SelectTrigger aria-label="Filter by data source" className="md:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sources</SelectItem>
                <SelectItem value="USER">USER</SelectItem>
                <SelectItem value="SYNTHETIC_SEED">SYNTHETIC_SEED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {error ? (
        <StatePanel
          state="error"
          title="Could not load cases"
          description={error.message}
          action={error.retryable ? { label: "Retry", onClick: refresh } : undefined}
        />
      ) : loading ? (
        <SkeletonList rows={5} />
      ) : items.length === 0 ? (
        filtersActive ? (
          <StatePanel
            state="empty"
            title="No matching cases"
            description="No cases match the current search and filters. Try clearing them, or create a new case."
            action={{
              label: "Clear filters",
              onClick: () => { setSearchInput(""); setStatus("ALL"); setSeverity("ALL"); setDataSource("ALL"); },
              disabled: seeding,
            }}
            secondaryAction={{ label: "New support case", onClick: () => setCreateOpen(true) }}
          />
        ) : (
          <StatePanel
            state="empty"
            title="No support cases yet"
            description="Create your first case or load clearly-labeled synthetic demo tickets to explore the full pipeline."
            action={{ label: "New support case", onClick: () => setCreateOpen(true), disabled: seeding }}
            secondaryAction={{ label: "Load demo tickets", onClick: () => void seedDemo() }}
          />
        )
      ) : (
        <>
          <div className="space-y-3">
            {items.map((c) => (
              <CaseCard key={c.id} caseData={c} navigate={navigate} onDelete={() => setDeleteTarget(c)} />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Showing {from}–{to} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft aria-hidden /> Prev
              </Button>
              <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        </>
      )}

      <NewCaseDialog open={createOpen} onOpenChange={setCreateOpen} navigate={navigate} />

      {/* Delete confirmation */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete case {deleteTarget?.key}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the case along with its analysis, reproduction kits and
              engineering link. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); void confirmDelete(); }}
            >
              {deleting ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
              Delete case
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CaseCard({
  caseData: c,
  navigate,
  onDelete,
}: {
  caseData: CaseDTO;
  navigate: (to: string) => void;
  onDelete: () => void;
}) {
  const open = () => navigate(`/intelligence/${c.id}`);
  const meta = [
    c.customer || "Unknown customer",
    [c.product, c.productVersion].filter(Boolean).join(" ") || "No product info",
    `created ${formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}`,
    c.kits.length > 0 ? `${c.kits.length} kit${c.kits.length === 1 ? "" : "s"}` : "no kits yet",
    c.engineeringLink?.bugRef ? `bug ${c.engineeringLink.bugRef}` : null,
  ].filter(Boolean) as string[];

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Open intelligence for ${c.key}`}
      onClick={open}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}
      className="cursor-pointer border-border/70 transition-colors hover:border-primary/40"
    >
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold">{c.key}</span>
            <CaseStatusBadge status={c.status} />
            <SeverityBadge severity={c.severity} />
            <DataSourceBadge dataSource={c.dataSource} />
            {c.duplicateCount > 0 ? <Badge variant="outline" className="text-xs">{c.duplicateCount} similar</Badge> : null}
            {c.analysis ? <AnalysisChip status={c.analysis.status} /> : null}
          </div>
          <p className="font-medium leading-snug">{c.title}</p>
          <p className="truncate text-xs text-muted-foreground">{meta.join(" · ")}</p>
        </div>
        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for case ${c.key}`}>
                <MoreVertical aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={open}>
                <ScanSearch aria-hidden /> Open intelligence
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash2 aria-hidden /> Delete case
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}

function TextField({ id, label, placeholder, value, onValue }: {
  id: string; label: string; placeholder?: string; value: string; onValue: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onValue(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function NewCaseDialog({
  open,
  onOpenChange,
  navigate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navigate: (to: string) => void;
}) {
  const [form, setForm] = useState({
    title: "",
    customer: "",
    severity: "P3" as Severity,
    product: "",
    productVersion: "",
    rawText: "",
  });
  const [creating, setCreating] = useState(false);

  // Fresh form every time the dialog opens.
  useEffect(() => {
    if (open) setForm({ title: "", customer: "", severity: "P3", product: "", productVersion: "", rawText: "" });
  }, [open]);

  const descLen = form.rawText.trim().length;

  async function submit() {
    if (form.title.trim().length < 6) {
      toast.error("Title must be at least 6 characters.");
      return;
    }
    if (descLen < 20) {
      toast.error("Description must be at least 20 characters.");
      return;
    }
    setCreating(true);
    try {
      const created = await api<CaseDTO>("/api/cases", {
        json: {
          title: form.title.trim(),
          customer: form.customer.trim(),
          severity: form.severity,
          product: form.product.trim(),
          productVersion: form.productVersion.trim(),
          rawText: form.rawText,
        },
      });
      toast.success(`Case ${created.key} created — running intelligence will happen on the next screen`);
      onOpenChange(false);
      navigate(`/intelligence/${created.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create the case.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New support case</DialogTitle>
          <DialogDescription>
            Capture the ticket as reported by the customer. Redaction runs before any AI sees the text.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <TextField id="nc-title" label="Title *" value={form.title} onValue={(v) => setForm((f) => ({ ...f, title: v }))} placeholder="Checkout fails with 500 for EU users" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="nc-customer" label="Customer" value={form.customer} onValue={(v) => setForm((f) => ({ ...f, customer: v }))} placeholder="Acme Corp" />
            <div className="space-y-1.5">
              <Label htmlFor="nc-severity">Severity</Label>
              <Select value={form.severity} onValueChange={(v) => setForm((f) => ({ ...f, severity: v as Severity }))}>
                <SelectTrigger id="nc-severity" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="nc-product" label="Product" value={form.product} onValue={(v) => setForm((f) => ({ ...f, product: v }))} placeholder="Jira Cloud" />
            <TextField id="nc-version" label="Product version" value={form.productVersion} onValue={(v) => setForm((f) => ({ ...f, productVersion: v }))} placeholder="v10.2.1" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="nc-desc">Description *</Label>
              <span className={cn("text-xs", descLen < 20 ? "text-danger" : "text-muted-foreground")}>
                {descLen}/20 characters min
              </span>
            </div>
            <Textarea
              id="nc-desc" value={form.rawText}
              onChange={(e) => setForm((f) => ({ ...f, rawText: e.target.value }))}
              className="min-h-40"
              placeholder="Paste the ticket body: what happened, expected vs actual behavior, error messages, request IDs…"
            />
          </div>
          <p className="flex items-start gap-2 rounded-md bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            <span>
              Redaction runs before AI: emails, API keys/tokens, Authorization headers, URL credentials,
              phone numbers and card numbers are replaced with [REDACTED:TYPE] tokens. Request IDs are
              preserved for debugging.
            </span>
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={creating}>Cancel</Button>
          <Button onClick={() => void submit()} disabled={creating}>
            {creating ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
            {creating ? "Creating…" : "Create case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

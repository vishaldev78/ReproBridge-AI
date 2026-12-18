"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Incident Management
// Filterable incident board with report/edit, one-click resolve,
// rich detail view with equipment snapshot, and safe deletes.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { format, parseISO, formatDistanceToNowStrict } from "date-fns";
import {
  CheckCircle2,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  SearchX,
  Siren,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { Equipment, Incident, IncidentInput } from "@/types";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  INCIDENT_STATUS_LABELS,
  SEVERITY_LABELS,
  SEVERITY_POINTS,
} from "@/types";
import {
  validateForm,
  incidentFormSchema,
  type FieldErrors,
} from "@/lib/validation";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/nightwatch/shared/primitives";
import {
  EquipmentStatusBadge,
  IncidentStatusBadge,
  RiskLevelBadge,
  SeverityBadge,
} from "@/components/nightwatch/shared/badges";
import { HealthScoreBar } from "@/components/nightwatch/shared/HealthScoreIndicator";

// ─── Form state model ────────────────────────────────────────────

interface IncidentFormState {
  equipmentId: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  status: string;
  reportedBy: string;
  assignedTo: string;
  resolutionNotes: string;
}

const EMPTY_INCIDENT_FORM: IncidentFormState = {
  equipmentId: "",
  title: "",
  description: "",
  category: "",
  severity: "",
  status: "open",
  reportedBy: "",
  assignedTo: "",
  resolutionNotes: "",
};

const fmtDateTime = (iso: string | null | undefined) =>
  iso ? format(parseISO(iso), "MMM d, yyyy HH:mm") : "—";

// ─── Small local building blocks ─────────────────────────────────

function FieldShell({
  id,
  label,
  required,
  error,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
        {required && <span className="text-[#f87171]"> *</span>}
      </Label>
      {children}
      {error && <p className="mt-1 text-[11px] text-[#f87171]">{error}</p>}
    </div>
  );
}

function MetaItem({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-[#14141f] px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 text-sm text-foreground",
          mono && "font-mono text-xs tabular-nums"
        )}
      >
        {value}
      </p>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// IncidentsView
// ═════════════════════════════════════════════════════════════════

export function IncidentsView() {
  const {
    filteredEquipment,
    equipment,
    incidents,
    matchesLocation,
    equipmentName,
    healthById,
    riskById,
    addIncident,
    updateIncident,
    resolveIncident,
    deleteIncident,
  } = useApp();
  const { toast } = useToast();

  // ── Filters ────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [equipmentFilter, setEquipmentFilter] = useState("all");

  const visibleIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents
      .filter((i) => matchesLocation(i.equipmentId))
      .filter((i) => severityFilter === "all" || i.severity === severityFilter)
      .filter((i) => statusFilter === "all" || i.status === statusFilter)
      .filter((i) => categoryFilter === "all" || i.category === categoryFilter)
      .filter(
        (i) => equipmentFilter === "all" || i.equipmentId === equipmentFilter
      )
      .filter((i) => {
        if (!q) return true;
        const haystack = [
          i.title,
          i.description,
          equipmentName(i.equipmentId),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const byUpdate =
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        if (byUpdate !== 0) return byUpdate;
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
  }, [
    incidents,
    matchesLocation,
    equipmentName,
    search,
    severityFilter,
    statusFilter,
    categoryFilter,
    equipmentFilter,
  ]);

  const hasActiveFilters =
    search.trim() !== "" ||
    severityFilter !== "all" ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    equipmentFilter !== "all";

  const openCount = useMemo(
    () => visibleIncidents.filter((i) => i.status === "open").length,
    [visibleIncidents]
  );
  const criticalCount = useMemo(
    () => visibleIncidents.filter((i) => i.severity === "critical").length,
    [visibleIncidents]
  );

  // ── Report / Edit form ─────────────────────────────────────────
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<IncidentFormState>(EMPTY_INCIDENT_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_INCIDENT_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (incident: Incident) => {
    setEditingId(incident.id);
    setForm({
      equipmentId: incident.equipmentId,
      title: incident.title,
      description: incident.description,
      category: incident.category,
      severity: incident.severity,
      status: incident.status,
      reportedBy: incident.reportedBy,
      assignedTo: incident.assignedTo,
      resolutionNotes: incident.resolutionNotes ?? "",
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = () => {
    const payload = {
      equipmentId: form.equipmentId,
      title: form.title,
      description: form.description,
      category: form.category,
      severity: form.severity,
      status: form.status,
      reportedBy: form.reportedBy,
      assignedTo: form.assignedTo,
      resolutionNotes: form.resolutionNotes,
    };
    const result = validateForm(incidentFormSchema, payload);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    const data = result.data;
    if (editingId) {
      updateIncident(editingId, {
        equipmentId: data.equipmentId,
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity,
        status: data.status,
        reportedBy: data.reportedBy,
        assignedTo: data.assignedTo ?? "",
        resolutionNotes: data.resolutionNotes ?? "",
      });
      toast({
        title: "Incident updated",
        description: `Changes to "${data.title}" were saved.`,
      });
    } else {
      addIncident({
        equipmentId: data.equipmentId,
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity,
        status: data.status,
        reportedBy: data.reportedBy,
        assignedTo: data.assignedTo ?? "",
        resolutionNotes: data.resolutionNotes ?? "",
      });
      toast({
        title: "Incident reported",
        description: `${equipmentName(data.equipmentId)} — "${data.title}" logged.`,
      });
    }
    setFormOpen(false);
    setForm(EMPTY_INCIDENT_FORM);
    setErrors({});
  };

  // ── Resolve dialog ─────────────────────────────────────────────
  const [resolveTarget, setResolveTarget] = useState<Incident | null>(null);
  const [resolveNotes, setResolveNotes] = useState("");

  const openResolve = (incident: Incident) => {
    setResolveTarget(incident);
    setResolveNotes("");
  };

  const confirmResolve = () => {
    if (!resolveTarget) return;
    const notes = resolveNotes.trim();
    resolveIncident(resolveTarget.id, notes);
    toast({
      title: "Incident resolved",
      description: notes
        ? `Resolution recorded for "${resolveTarget.title}".`
        : "Saved without resolution notes.",
    });
    setResolveTarget(null);
    setResolveNotes("");
  };

  // ── Details dialog ─────────────────────────────────────────────
  const [detailIncident, setDetailIncident] = useState<Incident | null>(null);
  const detailEquipment: Equipment | undefined = detailIncident
    ? equipment.find((e) => e.id === detailIncident.equipmentId)
    : undefined;
  const detailHealth = detailIncident
    ? healthById(detailIncident.equipmentId)
    : undefined;
  const detailRisk = detailIncident
    ? riskById(detailIncident.equipmentId)
    : undefined;

  // ── Delete confirmation ────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<Incident | null>(null);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteIncident(deleteTarget.id);
    setDeleteTarget(null);
    toast({
      title: "Incident deleted",
      description: "The incident record was removed permanently.",
    });
  };

  // ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative lg:flex-1">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search incidents by title, description or equipment…"
              aria-label="Search incidents"
              className="pl-9"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:contents">
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger
                className="w-full lg:w-[150px]"
                aria-label="Filter by severity"
              >
                <SelectValue placeholder="All Severities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                {INCIDENT_SEVERITIES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {SEVERITY_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                className="w-full lg:w-[150px]"
                aria-label="Filter by status"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {INCIDENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {INCIDENT_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                className="w-full lg:w-[150px]"
                aria-label="Filter by category"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {INCIDENT_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {INCIDENT_CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger
                className="w-full lg:w-[150px]"
                aria-label="Filter by equipment"
              >
                <SelectValue placeholder="All Equipment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                {filteredEquipment.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={openCreate}
              className="h-11 w-full shrink-0 bg-primary text-primary-foreground lg:ml-auto lg:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Report Incident
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums text-foreground">
            {visibleIncidents.length}
          </span>{" "}
          incidents ·{" "}
          <span className="font-mono tabular-nums text-[#f87171]">
            {openCount}
          </span>{" "}
          open ·{" "}
          <span className="font-mono tabular-nums text-[#f87171]">
            {criticalCount}
          </span>{" "}
          critical
        </p>
      </Card>

      {/* Incidents table */}
      <Card className="overflow-hidden p-0">
        {visibleIncidents.length === 0 ? (
          <div className="p-4">
            {hasActiveFilters ? (
              <EmptyState
                icon={SearchX}
                title="No incidents match your filters"
                description="Adjust or clear the filters to review other incidents."
                className="border-0 bg-transparent"
              />
            ) : (
              <EmptyState
                icon={Siren}
                title="No incidents reported"
                description="Report an incident to start tracking issues across the plant."
                action={
                  <Button
                    onClick={openCreate}
                    className="h-11 bg-primary text-primary-foreground"
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                    Report Incident
                  </Button>
                }
                className="border-0 bg-transparent"
              />
            )}
          </div>
        ) : (
          <div className="max-h-[560px] overflow-x-auto overflow-y-auto [&_[data-slot=table-container]]:overflow-x-visible">
            <Table className="min-w-[960px]">
              <TableHeader className="sticky top-0 z-10 bg-[#14141f]">
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Incident
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Category
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Severity
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Assigned
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Updated
                  </TableHead>
                  <TableHead className="px-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleIncidents.map((inc) => (
                  <TableRow
                    key={inc.id}
                    className="cursor-pointer border-border/50 transition-colors hover:bg-[#1c1c28]/60"
                    onClick={() => setDetailIncident(inc)}
                  >
                    <TableCell className="px-3 py-2.5">
                      <div className="text-sm font-medium text-foreground">
                        {inc.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {equipmentName(inc.equipmentId)} · reported{" "}
                        {formatDistanceToNowStrict(parseISO(inc.createdAt), {
                          addSuffix: true,
                        })}
                      </div>
                    </TableCell>
                    <TableCell className="px-3 text-xs text-muted-foreground">
                      {INCIDENT_CATEGORY_LABELS[inc.category]}
                    </TableCell>
                    <TableCell className="px-3">
                      <SeverityBadge severity={inc.severity} />
                    </TableCell>
                    <TableCell className="px-3">
                      <IncidentStatusBadge status={inc.status} />
                    </TableCell>
                    <TableCell className="px-3 text-xs text-muted-foreground">
                      {inc.assignedTo || "—"}
                    </TableCell>
                    <TableCell className="px-3 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatDistanceToNowStrict(parseISO(inc.updatedAt))} ago
                    </TableCell>
                    <TableCell className="px-3">
                      <div
                        className="flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label="View details"
                          onClick={() => setDetailIncident(inc)}
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label="Edit incident"
                          onClick={() => openEdit(inc)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </Button>
                        {inc.status !== "resolved" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#4ade80] hover:bg-[#22C55E]/10"
                            aria-label="Resolve incident"
                            onClick={() => openResolve(inc)}
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#f87171] hover:bg-[#EF4444]/10"
                          aria-label="Delete incident"
                          onClick={() => setDeleteTarget(inc)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Report / Edit dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o);
          if (!o) setErrors({});
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Incident" : "Report Incident"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the incident record below."
                : "Log a new incident against a registered equipment unit."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
          >
            <div className="sm:col-span-2">
              <FieldShell
                label="Equipment"
                required
                error={errors.equipmentId}
              >
                <Select
                  value={form.equipmentId || undefined}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, equipmentId: v }))
                  }
                >
                  <SelectTrigger
                    className="w-full"
                    aria-label="Affected equipment"
                  >
                    <SelectValue placeholder="Select equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredEquipment.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldShell>
            </div>

            <div className="sm:col-span-2">
              <FieldShell id="inc-title" label="Title" required error={errors.title}>
                <Input
                  id="inc-title"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="e.g. Hydraulic pressure drop on line 2"
                  aria-label="Incident title"
                />
              </FieldShell>
            </div>

            <div className="sm:col-span-2">
              <FieldShell
                id="inc-description"
                label="Description"
                required
                error={errors.description}
              >
                <Textarea
                  id="inc-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Describe the observed symptoms, circumstances and impact…"
                  aria-label="Incident description"
                />
              </FieldShell>
            </div>

            <FieldShell label="Category" required error={errors.category}>
              <Select
                value={form.category || undefined}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, category: v }))
                }
              >
                <SelectTrigger className="w-full" aria-label="Incident category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {INCIDENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {INCIDENT_CATEGORY_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldShell>

            <FieldShell label="Severity" required error={errors.severity}>
              <Select
                value={form.severity || undefined}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, severity: v }))
                }
              >
                <SelectTrigger className="w-full" aria-label="Incident severity">
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {INCIDENT_SEVERITIES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SEVERITY_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Drives health deductions:{" "}
                {INCIDENT_SEVERITIES.map(
                  (s) => `${s} ${SEVERITY_POINTS[s]}`
                ).join(" · ")}{" "}
                points
              </p>
            </FieldShell>

            <FieldShell label="Status" required error={errors.status}>
              <Select
                value={form.status || undefined}
                onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}
              >
                <SelectTrigger className="w-full" aria-label="Incident status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {INCIDENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {INCIDENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldShell>

            <FieldShell
              id="inc-reported-by"
              label="Reported by"
              required
              error={errors.reportedBy}
            >
              <Input
                id="inc-reported-by"
                value={form.reportedBy}
                onChange={(e) =>
                  setForm((f) => ({ ...f, reportedBy: e.target.value }))
                }
                placeholder="e.g. J. Moreau"
                aria-label="Reported by"
              />
            </FieldShell>

            <div className="sm:col-span-2">
              <FieldShell
                id="inc-assigned-to"
                label="Assigned to"
                error={errors.assignedTo}
              >
                <Input
                  id="inc-assigned-to"
                  value={form.assignedTo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, assignedTo: e.target.value }))
                  }
                  placeholder="Technician or team — optional"
                  aria-label="Assigned to"
                />
              </FieldShell>
            </div>

            {form.status === "resolved" && (
              <div className="sm:col-span-2">
                <FieldShell
                  id="inc-resolution-notes"
                  label="Resolution notes"
                  error={errors.resolutionNotes}
                >
                  <Textarea
                    id="inc-resolution-notes"
                    rows={3}
                    value={form.resolutionNotes}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        resolutionNotes: e.target.value,
                      }))
                    }
                    placeholder="Describe what was done to resolve this incident…"
                    aria-label="Resolution notes"
                  />
                </FieldShell>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-11 bg-primary px-6 text-primary-foreground"
              >
                {editingId ? "Save Changes" : "Report Incident"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resolve dialog */}
      <Dialog
        open={resolveTarget !== null}
        onOpenChange={(o) => {
          if (!o) {
            setResolveTarget(null);
            setResolveNotes("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Resolve incident</DialogTitle>
            <DialogDescription>
              {`Mark "${resolveTarget?.title ?? ""}" as resolved. This stops health deductions for this incident.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="resolve-notes" className="text-xs">
              Resolution notes — describe what was done
            </Label>
            <Textarea
              id="resolve-notes"
              rows={4}
              value={resolveNotes}
              onChange={(e) => setResolveNotes(e.target.value)}
              placeholder="e.g. Replaced worn bearing, verified alignment and lubrication…"
              aria-label="Resolution notes"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setResolveTarget(null);
                setResolveNotes("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="h-11 bg-primary px-6 text-primary-foreground"
              onClick={confirmResolve}
            >
              Resolve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Details dialog */}
      <Dialog
        open={detailIncident !== null}
        onOpenChange={(o) => {
          if (!o) setDetailIncident(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
          {detailIncident && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-[#14141f] px-2.5 py-1 text-xs text-foreground">
                  {equipmentName(detailIncident.equipmentId)}
                </span>
                {detailEquipment && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-[#14141f] px-2.5 py-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" aria-hidden />
                    {detailEquipment.location}
                  </span>
                )}
                <SeverityBadge severity={detailIncident.severity} />
                <IncidentStatusBadge status={detailIncident.status} />
              </div>
              <DialogHeader>
                <DialogTitle>{detailIncident.title}</DialogTitle>
                <DialogDescription className="text-xs">
                  Reported{" "}
                  {formatDistanceToNowStrict(
                    parseISO(detailIncident.createdAt),
                    { addSuffix: true }
                  )}{" "}
                  by {detailIncident.reportedBy}
                </DialogDescription>
              </DialogHeader>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {detailIncident.description}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <MetaItem label="Reported by" value={detailIncident.reportedBy} />
                <MetaItem
                  label="Assigned to"
                  value={detailIncident.assignedTo || "—"}
                />
                <MetaItem
                  label="Created"
                  value={fmtDateTime(detailIncident.createdAt)}
                  mono
                />
                <MetaItem
                  label="Updated"
                  value={fmtDateTime(detailIncident.updatedAt)}
                  mono
                />
                <MetaItem
                  label="Resolved at"
                  value={detailIncident.resolvedAt
                    ? fmtDateTime(detailIncident.resolvedAt)
                    : "—"}
                  mono
                />
              </div>
              {detailIncident.resolutionNotes && (
                <div className="rounded-r-md border-l-2 border-[#22C55E]/40 bg-[#14141f] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#4ade80]">
                    Resolution notes
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                    {detailIncident.resolutionNotes}
                  </p>
                </div>
              )}
              <div className="rounded-lg border border-border/60 bg-[#14141f] p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Equipment snapshot
                </p>
                {detailEquipment ? (
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <EquipmentStatusBadge
                      status={detailEquipment.operationalStatus}
                    />
                    {detailHealth && (
                      <HealthScoreBar
                        health={detailHealth}
                        className="w-[130px]"
                      />
                    )}
                    {detailRisk && (
                      <RiskLevelBadge level={detailRisk.riskLevel} />
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    The affected equipment no longer exists in the registry.
                  </p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete incident?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This removes the incident record for "${deleteTarget?.title ?? ""}" permanently.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#EF4444] text-white hover:bg-[#DC2626]"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Equipment Registry
// Searchable, filterable registry with full CRUD, per-unit drill
// down (overview / incidents / maintenance / health & risk) and
// cascade-aware delete confirmation.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { format, parseISO, formatDistanceToNowStrict } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  Siren,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type {
  Equipment,
  EquipmentInput,
  Incident,
  Maintenance,
} from "@/types";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
  EQUIPMENT_STATUSES,
  EQUIPMENT_STATUS_LABELS,
  MAINTENANCE_TYPE_LABELS,
} from "@/types";
import {
  validateForm,
  equipmentFormSchema,
  type FieldErrors,
} from "@/lib/validation";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  MaintenanceStatusBadge,
  PriorityBadge,
  RiskLevelBadge,
  SeverityBadge,
} from "@/components/nightwatch/shared/badges";
import {
  HealthBreakdown,
  HealthScoreBar,
  HealthScoreIndicator,
} from "@/components/nightwatch/shared/HealthScoreIndicator";

// ─── Form state model ────────────────────────────────────────────

interface EquipmentFormState {
  name: string;
  manufacturer: string;
  model: string;
  location: string;
  category: string;
  operationalStatus: string;
  installationDate: string;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
}

const EMPTY_EQUIPMENT_FORM: EquipmentFormState = {
  name: "",
  manufacturer: "",
  model: "",
  location: "",
  category: "",
  operationalStatus: "",
  installationDate: "",
  lastMaintenanceDate: "",
  nextMaintenanceDate: "",
};

const fmtDate = (iso: string | null | undefined) =>
  iso ? format(parseISO(iso), "MMM d, yyyy") : "—";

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

function DetailItem({
  label,
  children,
  mono = false,
  span = false,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
  span?: boolean;
}) {
  return (
    <div className={span ? "sm:col-span-2" : undefined}>
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1 text-sm text-foreground",
          mono && "font-mono text-xs tabular-nums break-all"
        )}
      >
        {children}
      </dd>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// EquipmentView
// ═════════════════════════════════════════════════════════════════

export function EquipmentView() {
  const {
    filteredEquipment,
    incidents,
    maintenance,
    locations,
    healthById,
    riskById,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    effectiveStatus,
  } = useApp();
  const { toast } = useToast();

  // ── Filters ────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const visibleEquipment = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredEquipment.filter((unit) => {
      if (categoryFilter !== "all" && unit.category !== categoryFilter)
        return false;
      if (statusFilter !== "all" && unit.operationalStatus !== statusFilter)
        return false;
      if (q) {
        const haystack = [
          unit.name,
          unit.model,
          unit.id,
          unit.manufacturer,
          unit.location,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [filteredEquipment, search, categoryFilter, statusFilter]);

  const criticalCount = useMemo(
    () =>
      filteredEquipment.filter((u) => u.operationalStatus === "critical").length,
    [filteredEquipment]
  );
  const attentionCount = useMemo(
    () =>
      filteredEquipment.filter((u) => u.operationalStatus === "warning").length,
    [filteredEquipment]
  );

  // ── Overdue helpers ────────────────────────────────────────────
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const todayStart = now.getTime();
  const isPastDate = (iso: string) => parseISO(iso).getTime() < todayStart;

  // ── Add / Edit form ────────────────────────────────────────────
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EquipmentFormState>(EMPTY_EQUIPMENT_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_EQUIPMENT_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (unit: Equipment) => {
    setEditingId(unit.id);
    setForm({
      name: unit.name,
      manufacturer: unit.manufacturer,
      model: unit.model,
      location: unit.location,
      category: unit.category,
      operationalStatus: unit.operationalStatus,
      installationDate: unit.installationDate,
      lastMaintenanceDate: unit.lastMaintenanceDate ?? "",
      nextMaintenanceDate: unit.nextMaintenanceDate ?? "",
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = () => {
    const payload = {
      name: form.name,
      manufacturer: form.manufacturer,
      model: form.model,
      location: form.location,
      category: form.category,
      operationalStatus: form.operationalStatus,
      installationDate: form.installationDate,
      lastMaintenanceDate: form.lastMaintenanceDate || null,
      nextMaintenanceDate: form.nextMaintenanceDate || null,
    };
    const result = validateForm(equipmentFormSchema, payload);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    const data = result.data;
    const normalized: EquipmentInput = {
      name: data.name,
      category: data.category,
      manufacturer: data.manufacturer,
      model: data.model,
      location: data.location,
      installationDate: data.installationDate,
      operationalStatus: data.operationalStatus,
      lastMaintenanceDate: data.lastMaintenanceDate ?? null,
      nextMaintenanceDate: data.nextMaintenanceDate ?? null,
    };
    if (editingId) {
      updateEquipment(editingId, normalized);
      toast({
        title: "Equipment updated",
        description: `${normalized.name} was saved to the registry.`,
      });
    } else {
      addEquipment(normalized);
      toast({
        title: "Equipment registered",
        description: `${normalized.name} was added to the registry.`,
      });
    }
    setFormOpen(false);
    setForm(EMPTY_EQUIPMENT_FORM);
    setErrors({});
  };

  // ── Details dialog ─────────────────────────────────────────────
  const [detailUnit, setDetailUnit] = useState<Equipment | null>(null);

  const detailIncidents = useMemo<Incident[]>(() => {
    if (!detailUnit) return [];
    return incidents
      .filter((i) => i.equipmentId === detailUnit.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [detailUnit, incidents]);

  const detailMaintenance = useMemo<Maintenance[]>(() => {
    if (!detailUnit) return [];
    return maintenance
      .filter((m) => m.equipmentId === detailUnit.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [detailUnit, maintenance]);

  const detailHealth = detailUnit ? healthById(detailUnit.id) : undefined;
  const detailRisk = detailUnit ? riskById(detailUnit.id) : undefined;

  // ── Delete confirmation ────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null);
  const deleteCounts = useMemo(() => {
    if (!deleteTarget) return { incidents: 0, maintenance: 0 };
    return {
      incidents: incidents.filter((i) => i.equipmentId === deleteTarget.id)
        .length,
      maintenance: maintenance.filter((m) => m.equipmentId === deleteTarget.id)
        .length,
    };
  }, [deleteTarget, incidents, maintenance]);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteEquipment(deleteTarget.id);
    setDeleteTarget(null);
    toast({
      title: "Equipment removed",
      description: `${name} and all related records were deleted.`,
    });
  };

  // ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search equipment by name, model or ID…"
                aria-label="Search equipment by name, model or ID"
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                className="w-full sm:w-[160px]"
                aria-label="Filter by category"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {EQUIPMENT_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {EQUIPMENT_CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                className="w-full sm:w-[160px]"
                aria-label="Filter by operational status"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {EQUIPMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {EQUIPMENT_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={openCreate}
              className="h-11 w-full bg-primary text-primary-foreground sm:ml-auto sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Add Equipment
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-mono tabular-nums text-foreground">
              {visibleEquipment.length}
            </span>{" "}
            of{" "}
            <span className="font-mono tabular-nums text-foreground">
              {filteredEquipment.length}
            </span>{" "}
            units ·{" "}
            <span className="font-mono tabular-nums text-[#f87171]">
              {criticalCount}
            </span>{" "}
            critical ·{" "}
            <span className="font-mono tabular-nums text-[#fbbf24]">
              {attentionCount}
            </span>{" "}
            requiring attention
          </p>
        </div>
      </Card>

      {/* Registry table */}
      <Card className="overflow-hidden p-0">
        {visibleEquipment.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Cpu}
              title="No equipment found"
              description="Adjust search or filters, or register new equipment."
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <div className="max-h-[560px] overflow-x-auto overflow-y-auto [&_[data-slot=table-container]]:overflow-x-visible">
            <Table className="min-w-[980px]">
              <TableHeader className="sticky top-0 z-10 bg-[#14141f]">
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Equipment
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Location
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Category
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Health
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Risk
                  </TableHead>
                  <TableHead className="px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Next Maint.
                  </TableHead>
                  <TableHead className="px-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleEquipment.map((unit) => {
                  const health = healthById(unit.id);
                  const risk = riskById(unit.id);
                  return (
                    <TableRow
                      key={unit.id}
                      className="cursor-pointer border-border/50 transition-colors hover:bg-[#1c1c28]/60"
                      onClick={() => setDetailUnit(unit)}
                    >
                      <TableCell className="px-3 py-2.5">
                        <div className="text-sm font-medium text-foreground">
                          {unit.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {unit.manufacturer} · {unit.model}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 text-xs text-muted-foreground">
                        {unit.location}
                      </TableCell>
                      <TableCell className="px-3 text-xs text-muted-foreground">
                        {EQUIPMENT_CATEGORY_LABELS[unit.category]}
                      </TableCell>
                      <TableCell className="px-3">
                        <EquipmentStatusBadge status={unit.operationalStatus} />
                      </TableCell>
                      <TableCell className="px-3">
                        {health ? (
                          <HealthScoreBar
                            health={health}
                            className="w-[110px]"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-3">
                        {risk ? (
                          <RiskLevelBadge level={risk.riskLevel} />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-3 font-mono text-xs tabular-nums">
                        {unit.nextMaintenanceDate ? (
                          isPastDate(unit.nextMaintenanceDate) ? (
                            <span className="flex items-center gap-1.5 text-[#f87171]">
                              {format(
                                parseISO(unit.nextMaintenanceDate),
                                "MMM d, yyyy"
                              )}
                              <span className="rounded bg-[#EF4444]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#f87171]">
                                OVERDUE
                              </span>
                            </span>
                          ) : (
                            format(parseISO(unit.nextMaintenanceDate), "MMM d, yyyy")
                          )
                        ) : (
                          "—"
                        )}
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
                            onClick={() => setDetailUnit(unit)}
                          >
                            <Eye className="h-4 w-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label="Edit equipment"
                            onClick={() => openEdit(unit)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#f87171] hover:bg-[#EF4444]/10"
                            aria-label="Delete equipment"
                            onClick={() => setDeleteTarget(unit)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Add / Edit dialog */}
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
              {editingId ? "Edit Equipment" : "Register Equipment"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the registry details for this unit."
                : "Add a new unit to the factory equipment registry."}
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
              <FieldShell id="eq-name" label="Name" required error={errors.name}>
                <Input
                  id="eq-name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. Hydraulic Press 12"
                  aria-label="Equipment name"
                />
              </FieldShell>
            </div>

            <FieldShell
              id="eq-manufacturer"
              label="Manufacturer"
              required
              error={errors.manufacturer}
            >
              <Input
                id="eq-manufacturer"
                value={form.manufacturer}
                onChange={(e) =>
                  setForm((f) => ({ ...f, manufacturer: e.target.value }))
                }
                placeholder="e.g. Bosch Rexroth"
                aria-label="Manufacturer"
              />
            </FieldShell>

            <FieldShell id="eq-model" label="Model" required error={errors.model}>
              <Input
                id="eq-model"
                value={form.model}
                onChange={(e) =>
                  setForm((f) => ({ ...f, model: e.target.value }))
                }
                placeholder="e.g. CBE-2000X"
                aria-label="Model number"
              />
            </FieldShell>

            <div className="sm:col-span-2">
              <FieldShell
                id="eq-location"
                label="Location"
                required
                error={errors.location}
              >
                <Input
                  id="eq-location"
                  list="nw-eq-locations"
                  value={form.location}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, location: e.target.value }))
                  }
                  placeholder="e.g. Line A — Assembly"
                  aria-label="Factory location"
                />
                <datalist id="nw-eq-locations">
                  {locations.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </FieldShell>
            </div>

            <FieldShell label="Category" required error={errors.category}>
              <Select
                value={form.category || undefined}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, category: v }))
                }
              >
                <SelectTrigger
                  className="w-full"
                  aria-label="Equipment category"
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {EQUIPMENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {EQUIPMENT_CATEGORY_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldShell>

            <FieldShell
              label="Operational status"
              required
              error={errors.operationalStatus}
            >
              <Select
                value={form.operationalStatus || undefined}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, operationalStatus: v }))
                }
              >
                <SelectTrigger
                  className="w-full"
                  aria-label="Operational status"
                >
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {EQUIPMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {EQUIPMENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldShell>

            <FieldShell
              id="eq-installation"
              label="Installation date"
              required
              error={errors.installationDate}
            >
              <Input
                id="eq-installation"
                type="date"
                value={form.installationDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, installationDate: e.target.value }))
                }
                aria-label="Installation date"
              />
            </FieldShell>

            <FieldShell
              id="eq-last-maintenance"
              label="Last maintenance"
              error={errors.lastMaintenanceDate}
            >
              <Input
                id="eq-last-maintenance"
                type="date"
                value={form.lastMaintenanceDate}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    lastMaintenanceDate: e.target.value,
                  }))
                }
                aria-label="Last maintenance date"
              />
            </FieldShell>

            <FieldShell
              id="eq-next-maintenance"
              label="Next maintenance"
              error={errors.nextMaintenanceDate}
            >
              <Input
                id="eq-next-maintenance"
                type="date"
                value={form.nextMaintenanceDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nextMaintenanceDate: e.target.value }))
                }
                aria-label="Next maintenance date"
              />
            </FieldShell>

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
                {editingId ? "Save Changes" : "Register Equipment"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details dialog */}
      <Dialog
        open={detailUnit !== null}
        onOpenChange={(o) => {
          if (!o) setDetailUnit(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[760px]">
          {detailUnit && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-3">
                  {detailUnit.name}
                  <EquipmentStatusBadge
                    status={detailUnit.operationalStatus}
                  />
                </DialogTitle>
                <DialogDescription>
                  {detailUnit.location} ·{" "}
                  {EQUIPMENT_CATEGORY_LABELS[detailUnit.category]}
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="overview">
                <TabsList className="bg-[#14141f]">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="incidents">Incidents</TabsTrigger>
                  <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
                  <TabsTrigger value="health">Health &amp; Risk</TabsTrigger>
                </TabsList>

                {/* Overview */}
                <TabsContent value="overview" className="mt-4">
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <DetailItem label="ID" mono>
                      {detailUnit.id}
                    </DetailItem>
                    <DetailItem label="Name">
                      {detailUnit.name}
                    </DetailItem>
                    <DetailItem label="Category">
                      {EQUIPMENT_CATEGORY_LABELS[detailUnit.category]}
                    </DetailItem>
                    <DetailItem label="Manufacturer">
                      {detailUnit.manufacturer}
                    </DetailItem>
                    <DetailItem label="Model">
                      {detailUnit.model}
                    </DetailItem>
                    <DetailItem label="Location">
                      {detailUnit.location}
                    </DetailItem>
                    <DetailItem label="Installation date" mono>
                      {fmtDate(detailUnit.installationDate)}
                    </DetailItem>
                    <DetailItem label="Operational status">
                      <EquipmentStatusBadge
                        status={detailUnit.operationalStatus}
                      />
                    </DetailItem>
                    <DetailItem label="Last maintenance" mono>
                      {fmtDate(detailUnit.lastMaintenanceDate)}
                    </DetailItem>
                    <DetailItem label="Next maintenance" mono>
                      {detailUnit.nextMaintenanceDate &&
                      isPastDate(detailUnit.nextMaintenanceDate) ? (
                        <span className="text-[#f87171]">
                          {fmtDate(detailUnit.nextMaintenanceDate)} · OVERDUE
                        </span>
                      ) : (
                        fmtDate(detailUnit.nextMaintenanceDate)
                      )}
                    </DetailItem>
                    <DetailItem label="Created" mono>
                      {fmtDateTime(detailUnit.createdAt)}
                    </DetailItem>
                    <DetailItem label="Updated" mono>
                      {fmtDateTime(detailUnit.updatedAt)}
                    </DetailItem>
                  </dl>
                </TabsContent>

                {/* Incidents */}
                <TabsContent value="incidents" className="mt-4">
                  {detailIncidents.length === 0 ? (
                    <EmptyState
                      icon={Siren}
                      title="No incidents recorded"
                      description="This unit has no reported incidents. Report one from the Incidents module."
                      className="py-8"
                    />
                  ) : (
                    <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                      {detailIncidents.map((inc) => (
                        <div
                          key={inc.id}
                          className="rounded-lg border border-border/60 bg-[#14141f] p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <SeverityBadge severity={inc.severity} />
                            <IncidentStatusBadge status={inc.status} />
                            <span className="text-sm font-medium text-foreground">
                              {inc.title}
                            </span>
                            <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">
                              {formatDistanceToNowStrict(
                                parseISO(inc.createdAt)
                              )}{" "}
                              ago
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                            {inc.description}
                          </p>
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            Assigned: {inc.assignedTo || "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Maintenance */}
                <TabsContent value="maintenance" className="mt-4">
                  {detailMaintenance.length === 0 ? (
                    <EmptyState
                      icon={Wrench}
                      title="No maintenance records"
                      description="No scheduled or completed maintenance found for this unit."
                      className="py-8"
                    />
                  ) : (
                    <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                      {detailMaintenance.map((task) => {
                        const dueOverdue =
                          isPastDate(task.dueDate) &&
                          task.status !== "completed";
                        return (
                          <div
                            key={task.id}
                            className="rounded-lg border border-border/60 bg-[#14141f] p-3"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <MaintenanceStatusBadge
                                status={effectiveStatus(task)}
                              />
                              <PriorityBadge priority={task.priority} />
                              <span className="text-sm font-medium text-foreground">
                                {task.title}
                              </span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs tabular-nums text-muted-foreground">
                              <span>
                                Type: {MAINTENANCE_TYPE_LABELS[task.type]}
                              </span>
                              <span
                                className={
                                  dueOverdue ? "text-[#f87171]" : undefined
                                }
                              >
                                Due: {fmtDate(task.dueDate)}
                              </span>
                              {task.completionDate && (
                                <span>
                                  Completed: {fmtDate(task.completionDate)}
                                </span>
                              )}
                            </div>
                            {task.notes && (
                              <p className="mt-2 text-xs text-muted-foreground">
                                {task.notes}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>

                {/* Health & Risk */}
                <TabsContent value="health" className="mt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-4 rounded-lg border border-border/60 bg-[#14141f] p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Health score
                      </p>
                      {detailHealth ? (
                        <>
                          <div className="flex justify-center">
                            <HealthScoreIndicator health={detailHealth} />
                          </div>
                          <HealthBreakdown health={detailHealth} />
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Health intelligence is unavailable for this unit.
                        </p>
                      )}
                    </div>
                    <div className="space-y-4 rounded-lg border border-border/60 bg-[#14141f] p-4">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Risk score
                      </p>
                      {detailRisk ? (
                        <>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-3xl font-semibold tabular-nums text-foreground">
                              {detailRisk.riskScore}
                            </span>
                            <RiskLevelBadge level={detailRisk.riskLevel} />
                          </div>
                          <div>
                            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                              Risk factors
                            </p>
                            <ul className="space-y-1.5">
                              {detailRisk.reasons.map((r, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2 text-xs text-muted-foreground"
                                >
                                  <AlertTriangle
                                    className={cn(
                                      "mt-0.5 h-3.5 w-3.5 shrink-0",
                                      detailRisk.riskLevel === "critical"
                                        ? "text-[#f87171]"
                                        : "text-[#fb923c]"
                                    )}
                                    aria-hidden
                                  />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          {detailRisk.recommendations.length > 0 && (
                            <div>
                              <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                                Recommendations
                              </p>
                              <ul className="space-y-1.5">
                                {detailRisk.recommendations.map((r, idx) => (
                                  <li
                                    key={idx}
                                    className="flex items-start gap-2 text-xs text-muted-foreground"
                                  >
                                    <ArrowRight
                                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c084fc]"
                                      aria-hidden
                                    />
                                    <span>{r}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <p className="text-[10px] text-muted-foreground">
                            Heuristic operational indicator derived from
                            recorded data — not a failure prediction.
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Risk assessment is unavailable for this unit.
                        </p>
                      )}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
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
            <AlertDialogTitle>Remove equipment?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This permanently removes "${deleteTarget?.name ?? ""}" along with ${deleteCounts.incidents} incident(s) and ${deleteCounts.maintenance} maintenance record(s). This cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#EF4444] text-white hover:bg-[#DC2626]"
              onClick={confirmDelete}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

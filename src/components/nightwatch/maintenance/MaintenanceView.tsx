"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Maintenance Operations view
// Task board with scheduling, editing, completion, details and
// deletion flows, all scoped to the active location filter.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import {
  AlarmClockOff,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { useApp } from "@/context/AppContext";
import type {
  Maintenance,
  MaintenanceInput,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceType,
} from "@/types";
import {
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_PRIORITY_LABELS,
  MAINTENANCE_STATUSES,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_TYPES,
  MAINTENANCE_TYPE_LABELS,
} from "@/types";
import { validateForm, maintenanceFormSchema, type FieldErrors } from "@/lib/validation";
import { useToast } from "@/hooks/use-toast";
import { EmptyState, StatCard } from "@/components/nightwatch/shared/primitives";
import {
  EquipmentStatusBadge,
  MaintenanceStatusBadge,
  PriorityBadge,
} from "@/components/nightwatch/shared/badges";
import { HealthScoreBar } from "@/components/nightwatch/shared/HealthScoreIndicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

// ─── Form model ──────────────────────────────────────────────────

interface MaintenanceFormState {
  equipmentId: string;
  title: string;
  description: string;
  type: MaintenanceType;
  priority: MaintenancePriority;
  assignedTo: string;
  dueDate: string;
  status: MaintenanceStatus;
  notes: string;
}

const EMPTY_FORM: MaintenanceFormState = {
  equipmentId: "",
  title: "",
  description: "",
  type: "preventive",
  priority: "medium",
  assignedTo: "",
  dueDate: "",
  status: "scheduled",
  notes: "",
};

/** parseISO that never yields a live-throwing Date. */
function safeParse(value: string): Date | null {
  const d = parseISO(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDueDate(value: string): string {
  const d = safeParse(value);
  return d ? format(d, "MMM d, yyyy") : value;
}

function formatDateTime(value: string): string {
  const d = safeParse(value);
  return d ? format(d, "MMM d, yyyy HH:mm") : "—";
}

function DetailField({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-lg border border-border/60 bg-[#14141f] px-3 py-2 ${className ?? ""}`}>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 text-sm text-foreground">{children}</div>
    </div>
  );
}

// ─── View ────────────────────────────────────────────────────────

export function MaintenanceView() {
  const {
    filteredEquipment,
    maintenance,
    matchesLocation,
    equipmentName,
    healthById,
    addMaintenance,
    updateMaintenance,
    completeMaintenance,
    deleteMaintenance,
    effectiveStatus,
  } = useApp();
  const { toast } = useToast();

  // Toolbar filters
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | MaintenancePriority>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MaintenanceStatus>("all");
  const [equipmentFilter, setEquipmentFilter] = useState<string>("all");

  // Schedule / edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MaintenanceFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Complete dialog
  const [completeId, setCompleteId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");

  // Details / delete
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // ─── Derived data ──────────────────────────────────────────────
  const tasks = useMemo(
    () => maintenance.filter((m) => matchesLocation(m.equipmentId)),
    [maintenance, matchesLocation]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<MaintenanceStatus, number> = {
      scheduled: 0,
      in_progress: 0,
      completed: 0,
      overdue: 0,
    };
    for (const t of tasks) counts[effectiveStatus(t)] += 1;
    return counts;
  }, [tasks, effectiveStatus]);

  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      const eff = effectiveStatus(t);
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (statusFilter !== "all" && eff !== statusFilter) return false;
      if (equipmentFilter !== "all" && t.equipmentId !== equipmentFilter) return false;
      if (q) {
        const haystack =
          `${t.title} ${equipmentName(t.equipmentId)} ${t.assignedTo}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    // Overdue first (due date ascending), then the rest (due date ascending).
    return [...filtered].sort((a, b) => {
      const aOver = effectiveStatus(a) === "overdue" ? 0 : 1;
      const bOver = effectiveStatus(b) === "overdue" ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [
    tasks,
    search,
    priorityFilter,
    statusFilter,
    equipmentFilter,
    effectiveStatus,
    equipmentName,
  ]);

  const editingTask = editingId
    ? maintenance.find((m) => m.id === editingId) ?? null
    : null;
  const completingTask = completeId
    ? maintenance.find((m) => m.id === completeId) ?? null
    : null;
  const detailsTask = detailsId
    ? maintenance.find((m) => m.id === detailsId) ?? null
    : null;
  const deletingTask = deleteId
    ? maintenance.find((m) => m.id === deleteId) ?? null
    : null;

  const detailsUnit = detailsTask
    ? filteredEquipment.find((e) => e.id === detailsTask.equipmentId) ?? null
    : null;

  // ─── Dialog openers (reset errors / transient state on open) ───
  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (id: string) => {
    const task = maintenance.find((m) => m.id === id);
    if (!task) return;
    setEditingId(id);
    setForm({
      equipmentId: task.equipmentId,
      title: task.title,
      description: task.description,
      type: task.type,
      priority: task.priority,
      assignedTo: task.assignedTo,
      dueDate: task.dueDate,
      status: task.status,
      notes: task.notes ?? "",
    });
    setErrors({});
    setFormOpen(true);
  };

  const openComplete = (id: string) => {
    setCompletionNotes("");
    setCompleteId(id);
  };

  // ─── Actions ───────────────────────────────────────────────────
  const submitForm = () => {
    const parsed = validateForm(maintenanceFormSchema, form);
    if (!parsed.success) {
      setErrors(parsed.errors);
      return;
    }
    setErrors({});
    const existing = editingId
      ? maintenance.find((m) => m.id === editingId)
      : undefined;
    const payload: MaintenanceInput = {
      ...parsed.data,
      notes: parsed.data.notes ?? "",
      completionDate:
        parsed.data.status === "completed"
          ? existing?.completionDate ?? new Date().toISOString()
          : undefined,
    };
    if (editingId) {
      updateMaintenance(editingId, payload);
      toast({
        title: "Task updated",
        description: `“${payload.title}” has been updated.`,
      });
    } else {
      addMaintenance(payload);
      toast({
        title: "Maintenance scheduled",
        description: `“${payload.title}” was added to the schedule for ${equipmentName(payload.equipmentId)}.`,
      });
    }
    setFormOpen(false);
  };

  const confirmComplete = () => {
    if (!completeId) return;
    const task = maintenance.find((m) => m.id === completeId);
    completeMaintenance(completeId, completionNotes.trim());
    toast({
      title: "Maintenance completed",
      description: task
        ? `“${task.title}” on ${equipmentName(task.equipmentId)} was marked completed.`
        : undefined,
    });
    setCompleteId(null);
    setCompletionNotes("");
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    const task = maintenance.find((m) => m.id === deleteId);
    deleteMaintenance(deleteId);
    toast({
      title: "Task deleted",
      description: task ? `“${task.title}” was permanently removed.` : undefined,
    });
    setDeleteId(null);
  };

  const setField = <K extends keyof MaintenanceFormState>(
    key: K,
    value: MaintenanceFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // ─── Render ────────────────────────────────────────────────────
  return (
    <section className="space-y-5" aria-label="Maintenance operations">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total Tasks" value={tasks.length} icon={ClipboardList} />
        <StatCard
          label="Scheduled"
          value={statusCounts.scheduled}
          icon={CalendarClock}
          tone="purple"
        />
        <StatCard
          label="In Progress"
          value={statusCounts.in_progress}
          icon={Loader}
          tone="amber"
        />
        <StatCard
          label="Completed"
          value={statusCounts.completed}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Overdue"
          value={statusCounts.overdue}
          icon={AlarmClockOff}
          tone="red"
        />
      </div>

      {/* Toolbar */}
      <Card className="border-border/60 bg-[#171722]">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, equipment or technician…"
              aria-label="Search maintenance tasks"
              className="pl-9"
            />
          </div>
          <Select
            value={priorityFilter}
            onValueChange={(v) => setPriorityFilter(v as "all" | MaintenancePriority)}
          >
            <SelectTrigger
              aria-label="Filter by priority"
              className="w-full lg:w-[160px]"
              size="sm"
            >
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {MAINTENANCE_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {MAINTENANCE_PRIORITY_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as "all" | MaintenanceStatus)}
          >
            <SelectTrigger
              aria-label="Filter by status"
              className="w-full lg:w-[160px]"
              size="sm"
            >
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {MAINTENANCE_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {MAINTENANCE_STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={equipmentFilter}
            onValueChange={setEquipmentFilter}
          >
            <SelectTrigger
              aria-label="Filter by equipment"
              className="w-full lg:w-[160px]"
              size="sm"
            >
              <SelectValue placeholder="All Equipment" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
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
            className="w-full lg:ml-auto lg:w-auto"
            aria-label="Schedule maintenance"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Schedule Maintenance
          </Button>
        </CardContent>
      </Card>

      {/* Maintenance table */}
      <Card className="overflow-hidden border-border/60 bg-[#171722] p-0">
        {visibleTasks.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Wrench}
              title="No maintenance tasks found"
              description="Adjust the filters above or schedule a new maintenance task for this zone."
            />
          </div>
        ) : (
          <div className="max-h-[560px] overflow-y-auto overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#14141f]">
                <tr className="border-b border-border/60">
                  {["Task", "Priority", "Technician", "Due Date", "Status"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-4 py-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
                      >
                        {heading}
                      </th>
                    )
                  )}
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
                  >
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleTasks.map((task) => {
                  const eff = effectiveStatus(task);
                  const overdue = eff === "overdue";
                  const due = safeParse(task.dueDate);
                  const daysOver =
                    overdue && due
                      ? Math.max(0, differenceInCalendarDays(new Date(), due))
                      : 0;
                  return (
                    <tr
                      key={task.id}
                      className="border-b border-border/40 transition-colors last:border-0 hover:bg-[#20202d]"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{task.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {equipmentName(task.equipmentId)} ·{" "}
                          {MAINTENANCE_TYPE_LABELS[task.type]}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {task.assignedTo || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              overdue ? "text-[#f87171]" : "text-muted-foreground"
                            }`}
                          >
                            {formatDueDate(task.dueDate)}
                          </span>
                          {overdue && (
                            <span className="whitespace-nowrap rounded bg-[#EF4444]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#f87171]">
                              OVERDUE {daysOver}d
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <MaintenanceStatusBadge status={eff} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            aria-label="View details"
                            title="View details"
                            onClick={() => setDetailsId(task.id)}
                          >
                            <Eye className="h-4 w-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            aria-label="Edit task"
                            title="Edit task"
                            onClick={() => openEdit(task.id)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </Button>
                          {eff !== "completed" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-[#4ade80] hover:text-[#4ade80]"
                              aria-label="Complete task"
                              title="Complete task"
                              onClick={() => openComplete(task.id)}
                            >
                              <CheckCircle2 className="h-4 w-4" aria-hidden />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#f87171] hover:text-[#f87171]"
                            aria-label="Delete task"
                            title="Delete task"
                            onClick={() => setDeleteId(task.id)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ─── Schedule / Edit dialog ──────────────────────────────── */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) setFormOpen(false);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Maintenance Task" : "Schedule Maintenance"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the details of this maintenance task."
                : "Create a new maintenance task for a monitored unit in this zone."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="mw-equipment">
                Equipment <span className="text-[#f87171]">*</span>
              </Label>
              <Select
                value={form.equipmentId}
                onValueChange={(v) => setField("equipmentId", v)}
              >
                <SelectTrigger
                  id="mw-equipment"
                  aria-label="Equipment"
                  aria-invalid={Boolean(errors.equipmentId)}
                  className="w-full"
                >
                  <SelectValue placeholder="Select equipment" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {filteredEquipment.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.name} — {unit.location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.equipmentId && (
                <p className="text-[11px] text-[#f87171]">{errors.equipmentId}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mw-title">
                Title <span className="text-[#f87171]">*</span>
              </Label>
              <Input
                id="mw-title"
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                placeholder="e.g. Replace drive belt"
                aria-invalid={Boolean(errors.title)}
              />
              {errors.title && (
                <p className="text-[11px] text-[#f87171]">{errors.title}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mw-description">
                Description <span className="text-[#f87171]">*</span>
              </Label>
              <Textarea
                id="mw-description"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                placeholder="Describe the work to be performed…"
                rows={3}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description && (
                <p className="text-[11px] text-[#f87171]">{errors.description}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mw-type">
                  Type <span className="text-[#f87171]">*</span>
                </Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setField("type", v as MaintenanceType)}
                >
                  <SelectTrigger
                    id="mw-type"
                    aria-label="Maintenance type"
                    aria-invalid={Boolean(errors.type)}
                    className="w-full"
                  >
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {MAINTENANCE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {MAINTENANCE_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.type && (
                  <p className="text-[11px] text-[#f87171]">{errors.type}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mw-priority">
                  Priority <span className="text-[#f87171]">*</span>
                </Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) =>
                    setField("priority", v as MaintenancePriority)
                  }
                >
                  <SelectTrigger
                    id="mw-priority"
                    aria-label="Maintenance priority"
                    aria-invalid={Boolean(errors.priority)}
                    className="w-full"
                  >
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {MAINTENANCE_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {MAINTENANCE_PRIORITY_LABELS[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.priority && (
                  <p className="text-[11px] text-[#f87171]">{errors.priority}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mw-assigned">
                  Assigned technician <span className="text-[#f87171]">*</span>
                </Label>
                <Input
                  id="mw-assigned"
                  value={form.assignedTo}
                  onChange={(e) => setField("assignedTo", e.target.value)}
                  placeholder="Technician name"
                  aria-invalid={Boolean(errors.assignedTo)}
                />
                {errors.assignedTo && (
                  <p className="text-[11px] text-[#f87171]">{errors.assignedTo}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mw-due">
                  Due date <span className="text-[#f87171]">*</span>
                </Label>
                <Input
                  id="mw-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setField("dueDate", e.target.value)}
                  aria-invalid={Boolean(errors.dueDate)}
                />
                {errors.dueDate && (
                  <p className="text-[11px] text-[#f87171]">{errors.dueDate}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mw-status">
                Status <span className="text-[#f87171]">*</span>
              </Label>
              <Select
                value={form.status}
                onValueChange={(v) => setField("status", v as MaintenanceStatus)}
              >
                <SelectTrigger
                  id="mw-status"
                  aria-label="Maintenance status"
                  aria-invalid={Boolean(errors.status)}
                  className="w-full"
                >
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {MAINTENANCE_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.status ? (
                <p className="text-[11px] text-[#f87171]">{errors.status}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Stored status — overdue highlighting is computed automatically
                  from the due date.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mw-notes">Notes</Label>
              <Textarea
                id="mw-notes"
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                placeholder="Optional notes, parts, reference numbers…"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitForm}>
              {editingId ? "Save Changes" : "Schedule Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Complete dialog ─────────────────────────────────────── */}
      <Dialog
        open={completeId !== null}
        onOpenChange={(open) => {
          if (!open) setCompleteId(null);
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Complete maintenance</DialogTitle>
            <DialogDescription>
              {completingTask
                ? `“${completingTask.title}” on ${equipmentName(completingTask.equipmentId)}.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={completionNotes}
            onChange={(e) => setCompletionNotes(e.target.value)}
            placeholder="Completion notes — what was done, findings, parts replaced"
            aria-label="Completion notes"
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteId(null)}>
              Cancel
            </Button>
            <Button onClick={confirmComplete}>Mark Completed</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Details dialog ──────────────────────────────────────── */}
      <Dialog
        open={detailsId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
          {detailsTask && (
            <>
              <DialogHeader>
                <DialogTitle>{detailsTask.title}</DialogTitle>
                <DialogDescription>
                  Maintenance task on {equipmentName(detailsTask.equipmentId)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Badges row */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#A855F7]/25 bg-[#A855F7]/10 px-2.5 py-0.5 text-xs font-medium text-[#c084fc]">
                    {MAINTENANCE_TYPE_LABELS[detailsTask.type]}
                  </span>
                  <PriorityBadge priority={detailsTask.priority} />
                  <MaintenanceStatusBadge status={effectiveStatus(detailsTask)} />
                </div>

                {/* Description */}
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Description
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                    {detailsTask.description}
                  </p>
                </div>

                {/* Meta grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailField label="Technician">
                    {detailsTask.assignedTo || "—"}
                  </DetailField>
                  <DetailField
                    label="Due date"
                    className={
                      effectiveStatus(detailsTask) === "overdue" ? "text-[#f87171]" : ""
                    }
                  >
                    <span
                      className={
                        effectiveStatus(detailsTask) === "overdue"
                          ? "font-mono tabular-nums text-[#f87171]"
                          : "font-mono tabular-nums"
                      }
                    >
                      {formatDueDate(detailsTask.dueDate)}
                    </span>
                  </DetailField>
                  <DetailField label="Created">
                    <span className="font-mono tabular-nums text-xs">
                      {formatDateTime(detailsTask.createdAt)}
                    </span>
                  </DetailField>
                  <DetailField label="Updated">
                    <span className="font-mono tabular-nums text-xs">
                      {formatDateTime(detailsTask.updatedAt)}
                    </span>
                  </DetailField>
                </div>

                {/* Completion block */}
                {detailsTask.status === "completed" && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Completed{" "}
                      {detailsTask.completionDate
                        ? formatDateTime(detailsTask.completionDate)
                        : "—"}
                    </p>
                    <div className="rounded-r-md border-l-2 border-[#22C55E]/40 bg-[#14141f] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-[#4ade80]">
                        Completion Notes
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                        {detailsTask.notes || "No completion notes recorded."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Unit snapshot */}
                {detailsUnit && (
                  <div className="space-y-2.5 rounded-lg border border-border/60 bg-[#14141f] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#c084fc]">
                      Unit Snapshot
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {detailsUnit.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {detailsUnit.location}
                        </p>
                      </div>
                      <EquipmentStatusBadge status={detailsUnit.operationalStatus} />
                    </div>
                    {healthById(detailsUnit.id) && (
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                          Health
                        </span>
                        <HealthScoreBar
                          health={healthById(detailsUnit.id)!}
                          className="flex-1"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Delete confirmation ─────────────────────────────────── */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <AlertDialogContent className="border-[#EF4444]/30 bg-[#171722]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete maintenance task?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingTask
                ? `“${deletingTask.title}” on ${equipmentName(deletingTask.equipmentId)} will be permanently removed. This action cannot be undone.`
                : "This maintenance task will be permanently removed. This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#EF4444] text-white hover:bg-[#EF4444]/90 focus-visible:ring-[#EF4444]/40"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

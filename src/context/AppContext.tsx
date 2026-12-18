"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Application Context
// Centralized client state + persistence + intelligence bindings.
// All state updates keep associated records consistent and append
// entries to the activity timeline.
// ═══════════════════════════════════════════════════════════════

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { v4 as uuid } from "uuid";
import type {
  Activity,
  ActivityType,
  BackupPayload,
  Equipment,
  EquipmentInput,
  Handover,
  HealthResult,
  Incident,
  IncidentInput,
  ImportResult,
  Maintenance,
  MaintenanceInput,
  MaintenanceStatus,
  RecurringPattern,
  RiskAssessment,
  ShiftDetails,
} from "@/types";
import { EQUIPMENT_STATUS_LABELS } from "@/types";
import { calculateAllEquipmentHealth } from "@/lib/health-engine";
import { analyzeAllEquipmentRisk } from "@/lib/risk-engine";
import {
  DEFAULT_RECURRENCE_WINDOW_DAYS,
  detectRecurringIncidents,
} from "@/lib/recurrence-engine";
import {
  effectiveMaintenanceStatus,
} from "@/lib/maintenance-engine";
import { generateHandoverReport } from "@/lib/handover-engine";
import { computeAnalytics } from "@/lib/analytics";
import {
  buildExportPayload,
  clearAllStorage,
  hasStoredData,
  loadActivities,
  loadEquipment,
  loadHandovers,
  loadIncidents,
  loadMaintenance,
  saveActivities,
  saveEquipment,
  saveHandovers,
  saveIncidents,
  saveMaintenance,
  validateImportPayload,
} from "@/lib/storage";
import {
  buildDemoActivities,
  buildDemoEquipment,
  buildDemoHandovers,
  buildDemoIncidents,
  buildDemoMaintenance,
} from "@/lib/demo-data";

const MAX_ACTIVITIES = 400;

export interface AppContextValue {
  hydrated: boolean;

  // raw collections
  equipment: Equipment[];
  incidents: Incident[];
  maintenance: Maintenance[];
  activities: Activity[];
  handovers: Handover[];

  // location filter (factory selector)
  selectedLocation: string; // "all" or a location string
  setSelectedLocation: (location: string) => void;
  locations: string[];
  filteredEquipment: Equipment[];
  matchesLocation: (equipmentId: string) => boolean;
  equipmentName: (equipmentId: string) => string;

  // equipment actions
  addEquipment: (input: EquipmentInput) => Equipment;
  updateEquipment: (id: string, input: Partial<EquipmentInput>) => void;
  deleteEquipment: (id: string) => { removedIncidents: number; removedMaintenance: number };

  // incident actions
  addIncident: (input: IncidentInput) => Incident;
  updateIncident: (id: string, input: Partial<IncidentInput>) => void;
  resolveIncident: (id: string, resolutionNotes: string) => void;
  deleteIncident: (id: string) => void;

  // maintenance actions
  addMaintenance: (input: MaintenanceInput) => Maintenance;
  updateMaintenance: (id: string, input: Partial<MaintenanceInput>) => void;
  completeMaintenance: (id: string, notes: string) => void;
  deleteMaintenance: (id: string) => void;

  // handover
  addHandover: (shift: ShiftDetails) => Handover;

  // activity
  addActivity: (
    type: ActivityType,
    entityType: Activity["entityType"],
    entityId: string,
    message: string
  ) => void;

  // data management
  exportData: () => BackupPayload;
  importData: (json: string) => ImportResult;
  resetDemoData: () => void;

  // derived intelligence (memoized maps)
  healthById: (equipmentId: string) => HealthResult | undefined;
  riskById: (equipmentId: string) => RiskAssessment | undefined;
  healthMap: Map<string, HealthResult>;
  riskMap: Map<string, RiskAssessment>;
  recurringPatterns: (windowDays?: number) => RecurringPattern[];
  effectiveStatus: (task: Maintenance) => MaintenanceStatus;
}

const AppContext = createContext<AppContextValue | null>(null);

function seedDemoData(): {
  equipment: Equipment[];
  incidents: Incident[];
  maintenance: Maintenance[];
  activities: Activity[];
  handovers: Handover[];
} {
  const equipment = buildDemoEquipment();
  const incidents = buildDemoIncidents();
  const maintenance = buildDemoMaintenance();
  const activities = buildDemoActivities(equipment, incidents, maintenance);
  const handovers = buildDemoHandovers();
  return { equipment, incidents, maintenance, activities, handovers };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>("all");

  // ─── Hydration (client-side, deferred to avoid sync setState in effect) ──
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      if (hasStoredData()) {
        setEquipment(loadEquipment());
        setIncidents(loadIncidents());
        setMaintenance(loadMaintenance());
        setActivities(loadActivities());
        setHandovers(loadHandovers());
      } else {
        const seeded = seedDemoData();
        setEquipment(seeded.equipment);
        setIncidents(seeded.incidents);
        setMaintenance(seeded.maintenance);
        setActivities(seeded.activities);
        setHandovers(seeded.handovers);
        saveEquipment(seeded.equipment);
        saveIncidents(seeded.incidents);
        saveMaintenance(seeded.maintenance);
        saveActivities(seeded.activities);
        saveHandovers(seeded.handovers);
      }
      setHydrated(true);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // ─── Persistence (after every change, post-hydration) ─────────
  useEffect(() => {
    if (hydrated) saveEquipment(equipment);
  }, [equipment, hydrated]);
  useEffect(() => {
    if (hydrated) saveIncidents(incidents);
  }, [incidents, hydrated]);
  useEffect(() => {
    if (hydrated) saveMaintenance(maintenance);
  }, [maintenance, hydrated]);
  useEffect(() => {
    if (hydrated) saveActivities(activities);
  }, [activities, hydrated]);
  useEffect(() => {
    if (hydrated) saveHandovers(handovers);
  }, [handovers, hydrated]);

  // ─── Derived intelligence (memoized before actions) ───────────
  const healthMap = useMemo(
    () => calculateAllEquipmentHealth(equipment, incidents, maintenance),
    [equipment, incidents, maintenance]
  );
  const riskMap = useMemo(
    () => analyzeAllEquipmentRisk(equipment, incidents, maintenance),
    [equipment, incidents, maintenance]
  );

  // ─── Activity log ─────────────────────────────────────────────
  const addActivity = useCallback(
    (
      type: ActivityType,
      entityType: Activity["entityType"],
      entityId: string,
      message: string
    ) => {
      const entry: Activity = {
        id: uuid(),
        type,
        entityType,
        entityId,
        message,
        createdAt: new Date().toISOString(),
      };
      setActivities((prev) => [entry, ...prev].slice(0, MAX_ACTIVITIES));
    },
    []
  );

  // ─── Equipment CRUD ───────────────────────────────────────────
  const addEquipment = useCallback(
    (input: EquipmentInput): Equipment => {
      const nowIso = new Date().toISOString();
      const unit: Equipment = {
        ...input,
        lastMaintenanceDate: input.lastMaintenanceDate ?? null,
        nextMaintenanceDate: input.nextMaintenanceDate ?? null,
        id: uuid(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setEquipment((prev) => [unit, ...prev]);
      addActivity(
        "equipment_registered",
        "equipment",
        unit.id,
        `${unit.name} registered at ${unit.location}.`
      );
      return unit;
    },
    [addActivity]
  );

  const updateEquipment = useCallback(
    (id: string, input: Partial<EquipmentInput>) => {
      setEquipment((prev) => {
        const existing = prev.find((e) => e.id === id);
        if (!existing) return prev;
        const statusChanged =
          input.operationalStatus !== undefined &&
          input.operationalStatus !== existing.operationalStatus;
        const updated: Equipment = {
          ...existing,
          ...input,
          id,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        };
        addActivity(
          statusChanged ? "equipment_status_changed" : "equipment_updated",
          "equipment",
          id,
          statusChanged
            ? `${updated.name} status changed to ${EQUIPMENT_STATUS_LABELS[updated.operationalStatus]}.`
            : `${updated.name} details updated.`
        );
        return prev.map((e) => (e.id === id ? updated : e));
      });
    },
    [addActivity]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      const unit = equipment.find((e) => e.id === id);
      const removedIncidents = incidents.filter((i) => i.equipmentId === id).length;
      const removedMaintenance = maintenance.filter((m) => m.equipmentId === id).length;
      setEquipment((prev) => prev.filter((e) => e.id !== id));
      setIncidents((prev) => prev.filter((i) => i.equipmentId !== id));
      setMaintenance((prev) => prev.filter((m) => m.equipmentId !== id));
      if (unit) {
        addActivity(
          "equipment_deleted",
          "equipment",
          id,
          `${unit.name} removed from the registry along with ${removedIncidents} incident(s) and ${removedMaintenance} maintenance record(s).`
        );
      }
      return { removedIncidents, removedMaintenance };
    },
    [equipment, incidents, maintenance, addActivity]
  );

  // ─── Incident CRUD ────────────────────────────────────────────
  const addIncident = useCallback(
    (input: IncidentInput): Incident => {
      const nowIso = new Date().toISOString();
      const incident: Incident = {
        ...input,
        id: uuid(),
        createdAt: nowIso,
        updatedAt: nowIso,
        resolutionNotes: input.resolutionNotes || undefined,
        resolvedAt:
          input.status === "resolved" ? (input.resolvedAt ?? nowIso) : undefined,
      };
      setIncidents((prev) => [incident, ...prev]);
      const unit = equipment.find((e) => e.id === incident.equipmentId);
      addActivity(
        "incident_created",
        "incident",
        incident.id,
        `${incident.severity.toUpperCase()} incident reported on ${unit?.name ?? "equipment"}: ${incident.title}.`
      );
      return incident;
    },
    [equipment, addActivity]
  );

  const updateIncident = useCallback(
    (id: string, input: Partial<IncidentInput>) => {
      setIncidents((prev) => {
        const existing = prev.find((i) => i.id === id);
        if (!existing) return prev;
        const nowIso = new Date().toISOString();
        const willResolve =
          input.status === "resolved" && existing.status !== "resolved";
        const updated: Incident = {
          ...existing,
          ...input,
          id,
          createdAt: existing.createdAt,
          updatedAt: nowIso,
          resolvedAt: willResolve
            ? nowIso
            : input.status && input.status !== "resolved"
              ? undefined
              : existing.resolvedAt,
        };
        const unit = equipment.find((e) => e.id === updated.equipmentId);
        addActivity(
          "incident_updated",
          "incident",
          id,
          `Incident “${updated.title}” updated (${unit?.name ?? "equipment"}).`
        );
        return prev.map((i) => (i.id === id ? updated : i));
      });
    },
    [equipment, addActivity]
  );

  const resolveIncident = useCallback(
    (id: string, resolutionNotes: string) => {
      setIncidents((prev) => {
        const existing = prev.find((i) => i.id === id);
        if (!existing) return prev;
        const nowIso = new Date().toISOString();
        const updated: Incident = {
          ...existing,
          status: "resolved",
          resolutionNotes: resolutionNotes || existing.resolutionNotes,
          resolvedAt: nowIso,
          updatedAt: nowIso,
        };
        const unit = equipment.find((e) => e.id === updated.equipmentId);
        addActivity(
          "incident_resolved",
          "incident",
          id,
          `Incident resolved on ${unit?.name ?? "equipment"}: ${updated.title}.`
        );
        return prev.map((i) => (i.id === id ? updated : i));
      });
    },
    [equipment, addActivity]
  );

  const deleteIncident = useCallback(
    (id: string) => {
      const existing = incidents.find((i) => i.id === id);
      setIncidents((prev) => prev.filter((i) => i.id !== id));
      if (existing) {
        const unit = equipment.find((e) => e.id === existing.equipmentId);
        addActivity(
          "incident_deleted",
          "incident",
          id,
          `Incident “${existing.title}” removed from ${unit?.name ?? "equipment"}.`
        );
      }
    },
    [incidents, equipment, addActivity]
  );

  // ─── Maintenance CRUD ─────────────────────────────────────────
  const addMaintenance = useCallback(
    (input: MaintenanceInput): Maintenance => {
      const nowIso = new Date().toISOString();
      const task: Maintenance = {
        ...input,
        notes: input.notes ?? "",
        id: uuid(),
        createdAt: nowIso,
        updatedAt: nowIso,
        completionDate: input.status === "completed" ? (input.completionDate ?? nowIso) : undefined,
      };
      setMaintenance((prev) => [task, ...prev]);
      const unit = equipment.find((e) => e.id === task.equipmentId);
      addActivity(
        "maintenance_scheduled",
        "maintenance",
        task.id,
        `${task.type} maintenance scheduled for ${unit?.name ?? "equipment"}: ${task.title}.`
      );
      return task;
    },
    [equipment, addActivity]
  );

  const updateMaintenance = useCallback(
    (id: string, input: Partial<MaintenanceInput>) => {
      setMaintenance((prev) => {
        const existing = prev.find((m) => m.id === id);
        if (!existing) return prev;
        const updated: Maintenance = {
          ...existing,
          ...input,
          id,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        };
        const unit = equipment.find((e) => e.id === updated.equipmentId);
        addActivity(
          "maintenance_updated",
          "maintenance",
          id,
          `Maintenance “${updated.title}” updated for ${unit?.name ?? "equipment"}.`
        );
        return prev.map((m) => (m.id === id ? updated : m));
      });
    },
    [equipment, addActivity]
  );

  const completeMaintenance = useCallback(
    (id: string, notes: string) => {
      const nowIso = new Date().toISOString();
      setMaintenance((prev) => {
        const existing = prev.find((m) => m.id === id);
        if (!existing) return prev;
        const updated: Maintenance = {
          ...existing,
          status: "completed",
          completionDate: nowIso,
          notes: notes || existing.notes,
          updatedAt: nowIso,
        };
        const unit = equipment.find((e) => e.id === updated.equipmentId);
        addActivity(
          "maintenance_completed",
          "maintenance",
          id,
          `Maintenance completed on ${unit?.name ?? "equipment"}: ${updated.title}.`
        );
        return prev.map((m) => (m.id === id ? updated : m));
      });
    },
    [equipment, addActivity]
  );

  const deleteMaintenance = useCallback(
    (id: string) => {
      const existing = maintenance.find((m) => m.id === id);
      setMaintenance((prev) => prev.filter((m) => m.id !== id));
      if (existing) {
        const unit = equipment.find((e) => e.id === existing.equipmentId);
        addActivity(
          "maintenance_deleted",
          "maintenance",
          id,
          `Maintenance “${existing.title}” removed from ${unit?.name ?? "equipment"}.`
        );
      }
    },
    [maintenance, equipment, addActivity]
  );

  // ─── Handover ─────────────────────────────────────────────────
  const addHandover = useCallback(
    (shift: ShiftDetails): Handover => {
      const report = generateHandoverReport(equipment, incidents, maintenance, shift, riskMap);
      const record: Handover = {
        id: uuid(),
        ...shift,
        generatedSummary: report.summary,
        createdAt: new Date().toISOString(),
      };
      setHandovers((prev) => [record, ...prev]);
      addActivity(
        "handover_generated",
        "handover",
        record.id,
        `Shift handover generated: ${shift.outgoingSupervisor || "—"} → ${shift.incomingSupervisor || "—"}.`
      );
      return record;
    },
    [equipment, incidents, maintenance, riskMap, addActivity]
  );

  // ─── Data management ──────────────────────────────────────────
  const exportData = useCallback((): BackupPayload => {
    const payload = buildExportPayload(equipment, incidents, maintenance, activities, handovers);
    addActivity("data_imported", "system", "export", `Data backup exported (${payload.equipment.length} equipment units).`);
    return payload;
  }, [equipment, incidents, maintenance, activities, handovers, addActivity]);

  const importData = useCallback(
    (json: string): ImportResult => {
      const result = validateImportPayload(json);
      if (!result.success || !result.imported) return result;
      let parsed: unknown;
      try {
        parsed = JSON.parse(json);
      } catch {
        return { success: false, error: "Invalid JSON." };
      }
      const candidate =
        typeof parsed === "object" &&
        parsed !== null &&
        "payload" in (parsed as Record<string, unknown>)
          ? (parsed as Record<string, unknown>).payload
          : parsed;
      const data = candidate as BackupPayload;
      // Replace the whole workspace with the imported snapshot.
      setEquipment(data.equipment);
      setIncidents(data.incidents);
      setMaintenance(data.maintenance);
      setActivities(data.activities);
      setHandovers(data.handovers);
      addActivity(
        "data_imported",
        "system",
        "import",
        `Backup imported: ${data.equipment.length} equipment, ${data.incidents.length} incidents, ${data.maintenance.length} maintenance records.`
      );
      return result;
    },
    [addActivity]
  );

  const resetDemoData = useCallback(() => {
    clearAllStorage();
    const seeded = seedDemoData();
    setEquipment(seeded.equipment);
    setIncidents(seeded.incidents);
    setMaintenance(seeded.maintenance);
    setActivities(seeded.activities);
    setHandovers(seeded.handovers);
    setSelectedLocation("all");
    saveEquipment(seeded.equipment);
    saveIncidents(seeded.incidents);
    saveMaintenance(seeded.maintenance);
    saveActivities(seeded.activities);
    saveHandovers(seeded.handovers);
  }, []);

  // ─── Derived intelligence accessors ───────────────────────────
  const healthById = useCallback(
    (id: string) => healthMap.get(id),
    [healthMap]
  );
  const riskById = useCallback((id: string) => riskMap.get(id), [riskMap]);

  const recurringPatterns = useCallback(
    (windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS) =>
      detectRecurringIncidents(incidents, equipment, windowDays),
    [incidents, equipment]
  );

  const effectiveStatus = useCallback((task: Maintenance) => {
    return effectiveMaintenanceStatus(task);
  }, []);

  // ─── Location filter ──────────────────────────────────────────
  const locations = useMemo(
    () =>
      Array.from(new Set(equipment.map((e) => e.location))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [equipment]
  );
  const filteredEquipment = useMemo(
    () =>
      selectedLocation === "all"
        ? equipment
        : equipment.filter((e) => e.location === selectedLocation),
    [equipment, selectedLocation]
  );
  const filteredIds = useMemo(
    () => new Set(filteredEquipment.map((e) => e.id)),
    [filteredEquipment]
  );
  const matchesLocation = useCallback(
    (equipmentId: string) => filteredIds.has(equipmentId),
    [filteredIds]
  );
  const equipmentName = useCallback(
    (id: string) => equipment.find((e) => e.id === id)?.name ?? "Unknown Equipment",
    [equipment]
  );

  const value: AppContextValue = {
    hydrated,
    equipment,
    incidents,
    maintenance,
    activities,
    handovers,
    selectedLocation,
    setSelectedLocation,
    locations,
    filteredEquipment,
    matchesLocation,
    equipmentName,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    addIncident,
    updateIncident,
    resolveIncident,
    deleteIncident,
    addMaintenance,
    updateMaintenance,
    completeMaintenance,
    deleteMaintenance,
    addHandover,
    addActivity,
    exportData,
    importData,
    resetDemoData,
    healthById,
    riskById,
    healthMap,
    riskMap,
    recurringPatterns,
    effectiveStatus,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

/** Convenience hook: analytics for the current location filter. */
export function useAnalytics(since: Date | null = null, trendDays?: number) {
  const { filteredEquipment, incidents, maintenance, matchesLocation, riskMap } = useApp();
  return useMemo(
    () =>
      computeAnalytics(
        filteredEquipment,
        incidents.filter((i) => matchesLocation(i.equipmentId)),
        maintenance.filter((m) => matchesLocation(m.equipmentId)),
        riskMap,
        { since, trendDays }
      ),
    [filteredEquipment, incidents, maintenance, matchesLocation, riskMap, since, trendDays]
  );
}


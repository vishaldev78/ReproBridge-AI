// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Storage Service (browser localStorage)
// Centralized, versioned, Zod-validated persistence.
// Data lives in the current browser only — it is never
// synchronized between users or devices.
// ═══════════════════════════════════════════════════════════════

import type {
  Activity,
  BackupPayload,
  Equipment,
  Handover,
  Incident,
  ImportResult,
  Maintenance,
} from "@/types";
import { z } from "zod";

export const STORAGE_KEYS = {
  equipment: "nightwatch_v1_equipment",
  incidents: "nightwatch_v1_incidents",
  maintenance: "nightwatch_v1_maintenance",
  activities: "nightwatch_v1_activity",
  handovers: "nightwatch_v1_handovers",
  settings: "nightwatch_v1_settings",
} as const;

// ─── Zod schemas (runtime validation of stored / imported data) ─

const isoDate = z.string().min(1);
const nullableIsoDate = z.string().nullable();
const isoDateTime = z.string().min(1);

const equipmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum([
    "electrical",
    "mechanical",
    "production",
    "packaging",
    "cooling",
    "other",
  ]),
  manufacturer: z.string(),
  model: z.string(),
  location: z.string().min(1),
  installationDate: isoDate,
  operationalStatus: z.enum([
    "running",
    "warning",
    "critical",
    "maintenance",
    "offline",
  ]),
  lastMaintenanceDate: nullableIsoDate,
  nextMaintenanceDate: nullableIsoDate,
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

const incidentSchema = z.object({
  id: z.string().min(1),
  equipmentId: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  category: z.enum([
    "electrical_failure",
    "mechanical_failure",
    "overheating",
    "vibration",
    "leakage",
    "safety_issue",
    "production_issue",
    "other",
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["open", "investigating", "in_progress", "resolved"]),
  reportedBy: z.string(),
  assignedTo: z.string(),
  resolutionNotes: z.string().optional(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  resolvedAt: isoDateTime.optional(),
});

const maintenanceSchema = z.object({
  id: z.string().min(1),
  equipmentId: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  type: z.enum(["preventive", "corrective", "inspection"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  assignedTo: z.string(),
  dueDate: isoDate,
  status: z.enum(["scheduled", "in_progress", "completed", "overdue"]),
  completionDate: isoDate.optional(),
  notes: z.string(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

const activitySchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "equipment_registered",
    "equipment_updated",
    "equipment_status_changed",
    "equipment_deleted",
    "incident_created",
    "incident_updated",
    "incident_resolved",
    "incident_deleted",
    "maintenance_scheduled",
    "maintenance_updated",
    "maintenance_completed",
    "maintenance_deleted",
    "risk_alert_generated",
    "handover_generated",
    "data_imported",
    "demo_reset",
  ]),
  entityType: z.enum(["equipment", "incident", "maintenance", "handover", "system"]),
  entityId: z.string().min(1),
  message: z.string().min(1),
  createdAt: isoDateTime,
});

const handoverSchema = z.object({
  id: z.string().min(1),
  outgoingSupervisor: z.string().min(1),
  incomingSupervisor: z.string().min(1),
  shiftStart: isoDateTime,
  shiftEnd: isoDateTime,
  productionNotes: z.string(),
  safetyNotes: z.string(),
  observations: z.string(),
  generatedSummary: z.string(),
  createdAt: isoDateTime,
});

const backupSchema = z.object({
  app: z.literal("nightwatch"),
  version: z.literal(1),
  exportedAt: isoDateTime,
  equipment: z.array(equipmentSchema),
  incidents: z.array(incidentSchema),
  maintenance: z.array(maintenanceSchema),
  activities: z.array(activitySchema),
  handovers: z.array(handoverSchema),
});

export {
  equipmentSchema,
  incidentSchema,
  maintenanceSchema,
  activitySchema,
  handoverSchema,
  backupSchema,
};

// ─── Safe JSON helpers ──────────────────────────────────────────

function isStorageAvailable(): boolean {
  try {
    const probe = "__nightwatch_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Parse and validate a JSON array stored under a key. Returns [] on any failure. */
function loadValidated<S extends z.ZodType<unknown[]>>(
  key: string,
  schema: S
): z.output<S> {
  if (typeof window === "undefined") return [] as z.output<S>;
  if (!isStorageAvailable()) return [] as z.output<S>;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [] as z.output<S>;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [] as z.output<S>;
    const result = schema.safeParse(parsed);
    if (!result.success) {
      console.warn(`NightWatch: stored data under "${key}" failed validation — resetting.`, result.error.issues.slice(0, 3));
      return [] as z.output<S>;
    }
    return result.data;
  } catch {
    console.warn(`NightWatch: could not parse stored data under "${key}" — resetting.`);
    return [] as z.output<S>;
  }
}

function saveRaw(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  if (!isStorageAvailable()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    console.warn(`NightWatch: could not persist "${key}".`);
    return false;
  }
}

// ─── Typed collection accessors ─────────────────────────────────

export function loadEquipment(): Equipment[] {
  return loadValidated(STORAGE_KEYS.equipment, z.array(equipmentSchema));
}
export function loadIncidents(): Incident[] {
  return loadValidated(STORAGE_KEYS.incidents, z.array(incidentSchema));
}
export function loadMaintenance(): Maintenance[] {
  return loadValidated(STORAGE_KEYS.maintenance, z.array(maintenanceSchema));
}
export function loadActivities(): Activity[] {
  return loadValidated(STORAGE_KEYS.activities, z.array(activitySchema));
}
export function loadHandovers(): Handover[] {
  return loadValidated(STORAGE_KEYS.handovers, z.array(handoverSchema));
}

export function saveEquipment(value: Equipment[]) {
  return saveRaw(STORAGE_KEYS.equipment, value);
}
export function saveIncidents(value: Incident[]) {
  return saveRaw(STORAGE_KEYS.incidents, value);
}
export function saveMaintenance(value: Maintenance[]) {
  return saveRaw(STORAGE_KEYS.maintenance, value);
}
export function saveActivities(value: Activity[]) {
  return saveRaw(STORAGE_KEYS.activities, value);
}
export function saveHandovers(value: Handover[]) {
  return saveRaw(STORAGE_KEYS.handovers, value);
}

export function hasStoredData(): boolean {
  if (typeof window === "undefined" || !isStorageAvailable()) return false;
  return window.localStorage.getItem(STORAGE_KEYS.equipment) !== null;
}

// ─── Export / Import ────────────────────────────────────────────

export function buildExportPayload(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[],
  activities: Activity[],
  handovers: Handover[]
): BackupPayload {
  return {
    app: "nightwatch",
    version: 1,
    exportedAt: new Date().toISOString(),
    equipment,
    incidents,
    maintenance,
    activities,
    handovers,
  };
}

/**
 * Validate an import payload. Every record is schema-checked and
 * duplicate IDs inside the file are rejected. Nothing is written
 * here — the caller decides what to do with the validated data
 * (existing records are never silently overwritten).
 */
export function validateImportPayload(json: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { success: false, error: "Invalid JSON — the file could not be parsed." };
  }

  // Accept both a raw payload and { payload: ... } wrappers
  const candidate =
    typeof parsed === "object" &&
    parsed !== null &&
    "payload" in (parsed as Record<string, unknown>)
      ? (parsed as Record<string, unknown>).payload
      : parsed;

  const result = backupSchema.safeParse(candidate);
  if (!result.success) {
    return {
      success: false,
      error:
        "Invalid backup file — records failed validation. Make sure this is a NightWatch JSON export.",
    };
  }

  const data = result.data;
  const checkDupes = (rows: { id: string }[], label: string): string | null => {
    const seen = new Set<string>();
    for (const row of rows) {
      if (seen.has(row.id)) return `Duplicate ${label} ID "${row.id}" found in the import file.`;
      seen.add(row.id);
    }
    return null;
  };

  const dupeError =
    checkDupes(data.equipment, "equipment") ??
    checkDupes(data.incidents, "incident") ??
    checkDupes(data.maintenance, "maintenance") ??
    checkDupes(data.activities, "activity") ??
    checkDupes(data.handovers, "handover");
  if (dupeError) return { success: false, error: dupeError };

  // Referential integrity: incidents/maintenance must reference known equipment
  const equipmentIds = new Set(data.equipment.map((e) => e.id));
  const dangling = data.incidents.filter((i) => !equipmentIds.has(i.equipmentId)).length;
  const danglingMaintenance = data.maintenance.filter(
    (m) => !equipmentIds.has(m.equipmentId)
  ).length;
  if (dangling > 0 || danglingMaintenance > 0) {
    return {
      success: false,
      error:
        "Import rejected — some incident or maintenance records reference equipment that does not exist in the backup.",
    };
  }

  return {
    success: true,
    imported: {
      equipment: data.equipment.length,
      incidents: data.incidents.length,
      maintenance: data.maintenance.length,
      activities: data.activities.length,
      handovers: data.handovers.length,
    },
  };
}

export function clearAllStorage(): void {
  if (typeof window === "undefined" || !isStorageAvailable()) return;
  for (const key of Object.values(STORAGE_KEYS)) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

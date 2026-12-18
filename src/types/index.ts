// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Core Data Models & Domain Constants
// ═══════════════════════════════════════════════════════════════

// ─── Equipment ──────────────────────────────────────────────────

export type EquipmentCategory =
  | "electrical"
  | "mechanical"
  | "production"
  | "packaging"
  | "cooling"
  | "other";

export type EquipmentStatus =
  | "running"
  | "warning"
  | "critical"
  | "maintenance"
  | "offline";

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  manufacturer: string;
  model: string;
  location: string;
  installationDate: string; // ISO date (yyyy-MM-dd)
  operationalStatus: EquipmentStatus;
  lastMaintenanceDate: string | null;
  nextMaintenanceDate: string | null;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export type EquipmentInput = Omit<
  Equipment,
  "id" | "createdAt" | "updatedAt"
> & { lastMaintenanceDate?: string | null; nextMaintenanceDate?: string | null };

export const EQUIPMENT_CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  electrical: "Electrical",
  mechanical: "Mechanical",
  production: "Production",
  packaging: "Packaging",
  cooling: "Cooling",
  other: "Other",
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  running: "Running",
  warning: "Warning",
  critical: "Critical",
  maintenance: "Under Maintenance",
  offline: "Offline",
};

export const EQUIPMENT_CATEGORIES = Object.keys(
  EQUIPMENT_CATEGORY_LABELS
) as EquipmentCategory[];

export const EQUIPMENT_STATUSES = Object.keys(
  EQUIPMENT_STATUS_LABELS
) as EquipmentStatus[];

// ─── Incidents ──────────────────────────────────────────────────

export type IncidentSeverity = "low" | "medium" | "high" | "critical";

export type IncidentStatus =
  | "open"
  | "investigating"
  | "in_progress"
  | "resolved";

export type IncidentCategory =
  | "electrical_failure"
  | "mechanical_failure"
  | "overheating"
  | "vibration"
  | "leakage"
  | "safety_issue"
  | "production_issue"
  | "other";

export interface Incident {
  id: string;
  equipmentId: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reportedBy: string;
  assignedTo: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export type IncidentInput = Omit<Incident, "id" | "createdAt" | "updatedAt"> & {
  resolutionNotes?: string;
  resolvedAt?: string;
};

export const INCIDENT_CATEGORY_LABELS: Record<IncidentCategory, string> = {
  electrical_failure: "Electrical Failure",
  mechanical_failure: "Mechanical Failure",
  overheating: "Overheating",
  vibration: "Vibration",
  leakage: "Leakage",
  safety_issue: "Safety Issue",
  production_issue: "Production Issue",
  other: "Other",
};

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  open: "Open",
  investigating: "Investigating",
  in_progress: "In Progress",
  resolved: "Resolved",
};

export const INCIDENT_CATEGORIES = Object.keys(
  INCIDENT_CATEGORY_LABELS
) as IncidentCategory[];

export const INCIDENT_SEVERITIES = Object.keys(
  SEVERITY_LABELS
) as IncidentSeverity[];

export const INCIDENT_STATUSES = Object.keys(
  INCIDENT_STATUS_LABELS
) as IncidentStatus[];

/** Severity → health deduction / risk points */
export const SEVERITY_POINTS: Record<IncidentSeverity, number> = {
  low: 5,
  medium: 10,
  high: 20,
  critical: 35,
};

// ─── Maintenance ────────────────────────────────────────────────

export type MaintenanceType = "preventive" | "corrective" | "inspection";

export type MaintenancePriority = "low" | "medium" | "high" | "critical";

export type MaintenanceStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "overdue";

export interface Maintenance {
  id: string;
  equipmentId: string;
  title: string;
  description: string;
  type: MaintenanceType;
  priority: MaintenancePriority;
  assignedTo: string;
  dueDate: string; // ISO date (yyyy-MM-dd)
  status: MaintenanceStatus;
  completionDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type MaintenanceInput = Omit<
  Maintenance,
  "id" | "createdAt" | "updatedAt"
> & {
  completionDate?: string;
  notes?: string;
};

export const MAINTENANCE_TYPE_LABELS: Record<MaintenanceType, string> = {
  preventive: "Preventive",
  corrective: "Corrective",
  inspection: "Inspection",
};

export const MAINTENANCE_PRIORITY_LABELS: Record<MaintenancePriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  overdue: "Overdue",
};

export const MAINTENANCE_TYPES = Object.keys(
  MAINTENANCE_TYPE_LABELS
) as MaintenanceType[];

export const MAINTENANCE_PRIORITIES = Object.keys(
  MAINTENANCE_PRIORITY_LABELS
) as MaintenancePriority[];

export const MAINTENANCE_STATUSES = Object.keys(
  MAINTENANCE_STATUS_LABELS
) as MaintenanceStatus[];

// ─── Activity ───────────────────────────────────────────────────

export type ActivityType =
  | "equipment_registered"
  | "equipment_updated"
  | "equipment_status_changed"
  | "equipment_deleted"
  | "incident_created"
  | "incident_updated"
  | "incident_resolved"
  | "incident_deleted"
  | "maintenance_scheduled"
  | "maintenance_updated"
  | "maintenance_completed"
  | "maintenance_deleted"
  | "risk_alert_generated"
  | "handover_generated"
  | "data_imported"
  | "demo_reset";

export interface Activity {
  id: string;
  type: ActivityType;
  entityType: "equipment" | "incident" | "maintenance" | "handover" | "system";
  entityId: string;
  message: string;
  createdAt: string;
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  equipment_registered: "Equipment registered",
  equipment_updated: "Equipment updated",
  equipment_status_changed: "Status changed",
  equipment_deleted: "Equipment removed",
  incident_created: "Incident reported",
  incident_updated: "Incident updated",
  incident_resolved: "Incident resolved",
  incident_deleted: "Incident removed",
  maintenance_scheduled: "Maintenance scheduled",
  maintenance_updated: "Maintenance updated",
  maintenance_completed: "Maintenance completed",
  maintenance_deleted: "Maintenance removed",
  risk_alert_generated: "Risk alert generated",
  handover_generated: "Handover generated",
  data_imported: "Data imported",
  demo_reset: "Demo data reset",
};

// ─── Handover ───────────────────────────────────────────────────

export interface Handover {
  id: string;
  outgoingSupervisor: string;
  incomingSupervisor: string;
  shiftStart: string; // ISO datetime
  shiftEnd: string; // ISO datetime
  productionNotes: string;
  safetyNotes: string;
  observations: string;
  generatedSummary: string;
  createdAt: string;
}

export interface ShiftDetails {
  outgoingSupervisor: string;
  incomingSupervisor: string;
  shiftStart: string;
  shiftEnd: string;
  productionNotes: string;
  safetyNotes: string;
  observations: string;
}

// ─── Intelligence results ───────────────────────────────────────

export type HealthClassification =
  | "healthy"
  | "attention"
  | "at_risk"
  | "critical";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface HealthDeduction {
  label: string;
  points: number;
  description: string;
}

export interface HealthResult {
  equipmentId: string;
  score: number;
  classification: HealthClassification;
  deductions: HealthDeduction[];
}

export const HEALTH_CLASSIFICATION_LABELS: Record<
  HealthClassification,
  string
> = {
  healthy: "Healthy",
  attention: "Attention",
  at_risk: "At Risk",
  critical: "Critical",
};

export interface RiskAssessment {
  equipmentId: string;
  riskLevel: RiskLevel;
  riskScore: number;
  reasons: string[];
  recommendations: string[];
  assessedAt: string;
}

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export interface RecurringPattern {
  equipmentId: string;
  equipmentName: string;
  category: IncidentCategory;
  count: number;
  incidentIds: string[];
  windowDays: number;
  firstAt: string;
  lastAt: string;
  recommendation: string;
}

// ─── Export / Import payload ────────────────────────────────────

export interface BackupPayload {
  app: "nightwatch";
  version: 1;
  exportedAt: string;
  equipment: Equipment[];
  incidents: Incident[];
  maintenance: Maintenance[];
  activities: Activity[];
  handovers: Handover[];
}

export interface ImportResult {
  success: boolean;
  error?: string;
  imported?: {
    equipment: number;
    incidents: number;
    maintenance: number;
    activities: number;
    handovers: number;
  };
}

// ─── Analytics ──────────────────────────────────────────────────

export interface NamedValue {
  name: string;
  value: number;
  key?: string;
}

export interface TrendPoint {
  date: string;
  total: number;
  critical: number;
  resolved: number;
}

export interface EquipmentMaintenanceBreakdown {
  name: string;
  completed: number;
  open: number;
}

export interface AnalyticsResult {
  healthDistribution: NamedValue[];
  statusDistribution: NamedValue[];
  severityDistribution: NamedValue[];
  categoryDistribution: NamedValue[];
  incidentTrend: TrendPoint[];
  maintenanceStatusDistribution: NamedValue[];
  maintenanceTypeDistribution: NamedValue[];
  maintenanceCompletionRate: number;
  maintenanceByEquipment: EquipmentMaintenanceBreakdown[];
  attentionEquipment: {
    id: string;
    name: string;
    location: string;
    health: number;
    classification: HealthClassification;
    riskLevel: RiskLevel;
  }[];
  totals: {
    equipment: number;
    incidents: number;
    openIncidents: number;
    maintenance: number;
    overdueMaintenance: number;
  };
}

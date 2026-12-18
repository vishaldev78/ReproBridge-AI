// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Analytics Engine
// Derives every statistic from actual stored records. Handles
// empty datasets gracefully and never fabricates numbers.
// ═══════════════════════════════════════════════════════════════

import type {
  AnalyticsResult,
  Equipment,
  EquipmentStatus,
  HealthClassification,
  Incident,
  IncidentCategory,
  IncidentSeverity,
  Maintenance,
  RiskAssessment,
} from "@/types";
import {
  EQUIPMENT_STATUS_LABELS,
  HEALTH_CLASSIFICATION_LABELS,
  INCIDENT_CATEGORY_LABELS,
  SEVERITY_LABELS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_TYPE_LABELS,
} from "@/types";
import { calculateEquipmentHealth } from "./health-engine";
import { effectiveMaintenanceStatus, isMaintenanceOverdue } from "./maintenance-engine";
import {
  format,
  subDays,
  startOfDay,
  isAfter,
  isBefore,
  parseISO,
} from "date-fns";

export const TREND_DAYS = 14;

function countBy<T extends string>(items: T[]): Map<T, number> {
  const map = new Map<T, number>();
  for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
  return map;
}

export function computeAnalytics(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[],
  riskById: Map<string, RiskAssessment>,
  options: { trendDays?: number; since?: Date | null; now?: Date } = {}
): AnalyticsResult {
  const { trendDays = TREND_DAYS, since = null, now = new Date() } = options;

  // ─── Health results (computed once per unit) ────────────────
  const healthResults = equipment.map((e) =>
    calculateEquipmentHealth(e, incidents, maintenance, now)
  );
  const healthCounts = countBy(healthResults.map((h) => h.classification));
  const healthDistribution = (
    ["healthy", "attention", "at_risk", "critical"] as HealthClassification[]
  ).map((key) => ({
    key,
    name: HEALTH_CLASSIFICATION_LABELS[key],
    value: healthCounts.get(key) ?? 0,
  }));

  // ─── Equipment status distribution ──────────────────────────
  const statusCounts = countBy(equipment.map((e) => e.operationalStatus));
  const statusDistribution = (
    ["running", "warning", "critical", "maintenance", "offline"] as EquipmentStatus[]
  ).map((key) => ({
    key,
    name: EQUIPMENT_STATUS_LABELS[key],
    value: statusCounts.get(key) ?? 0,
  }));

  // ─── Incident severity distribution ─────────────────────────
  const filteredIncidents = since
    ? incidents.filter((i) => {
        try {
          return isAfter(parseISO(i.createdAt), since);
        } catch {
          return false;
        }
      })
    : incidents;

  const severityCounts = countBy(filteredIncidents.map((i) => i.severity));
  const severityDistribution = (
    ["low", "medium", "high", "critical"] as IncidentSeverity[]
  ).map((key) => ({
    key,
    name: SEVERITY_LABELS[key],
    value: severityCounts.get(key) ?? 0,
  }));

  // ─── Incident category distribution ─────────────────────────
  const categoryCounts = countBy(filteredIncidents.map((i) => i.category));
  const categoryDistribution = (Object.keys(INCIDENT_CATEGORY_LABELS) as IncidentCategory[])
    .map((key) => ({
      key,
      name: INCIDENT_CATEGORY_LABELS[key],
      value: categoryCounts.get(key) ?? 0,
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);

  // ─── Incident trend (last N days) ───────────────────────────
  const trend: AnalyticsResult["incidentTrend"] = [];
  for (let d = trendDays - 1; d >= 0; d--) {
    const day = startOfDay(subDays(now, d));
    const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);
    const dayIncidents = incidents.filter((i) => {
      try {
        const ts = parseISO(i.createdAt);
        return !isBefore(ts, day) && isBefore(ts, next);
      } catch {
        return false;
      }
    });
    trend.push({
      date: format(day, "MMM d"),
      total: dayIncidents.length,
      critical: dayIncidents.filter(
        (i) => i.severity === "critical" || i.severity === "high"
      ).length,
      resolved: dayIncidents.filter((i) => i.status === "resolved").length,
    });
  }

  // ─── Maintenance distributions ──────────────────────────────
  const filteredMaintenance = since
    ? maintenance.filter((m) => {
        try {
          return isAfter(parseISO(m.createdAt), since);
        } catch {
          return false;
        }
      })
    : maintenance;

  const effective = filteredMaintenance.map((m) => effectiveMaintenanceStatus(m, now));
  const mStatusCounts = countBy(effective);
  const maintenanceStatusDistribution = (
    ["scheduled", "in_progress", "completed", "overdue"] as const
  ).map((key) => ({
    key,
    name: MAINTENANCE_STATUS_LABELS[key],
    value: mStatusCounts.get(key) ?? 0,
  }));

  const mTypeCounts = countBy(filteredMaintenance.map((m) => m.type));
  const maintenanceTypeDistribution = (
    Object.keys(MAINTENANCE_TYPE_LABELS) as Array<keyof typeof MAINTENANCE_TYPE_LABELS>
  ).map((key) => ({
    key,
    name: MAINTENANCE_TYPE_LABELS[key],
    value: mTypeCounts.get(key) ?? 0,
  }));

  const completed = effective.filter((s) => s === "completed").length;
  const maintenanceCompletionRate =
    filteredMaintenance.length === 0
      ? 0
      : Math.round((completed / filteredMaintenance.length) * 100);

  // ─── Maintenance per equipment ──────────────────────────────
  const maintenanceByEquipment = equipment
    .map((e) => {
      const tasks = filteredMaintenance.filter((m) => m.equipmentId === e.id);
      return {
        name: e.name,
        completed: tasks.filter((t) => effectiveMaintenanceStatus(t, now) === "completed").length,
        open: tasks.filter((t) => effectiveMaintenanceStatus(t, now) !== "completed").length,
      };
    })
    .filter((row) => row.completed + row.open > 0)
    .sort((a, b) => b.open + b.completed - (a.open + a.completed))
    .slice(0, 10);

  // ─── Equipment requiring attention ──────────────────────────
  const attentionEquipment = equipment
    .map((e) => {
      const risk = riskById.get(e.id);
      const result = calculateEquipmentHealth(e, incidents, maintenance, now);
      return {
        id: e.id,
        name: e.name,
        location: e.location,
        health: result.score,
        classification: result.classification,
        riskLevel: risk?.riskLevel ?? ("low" as const),
      };
    })
    .filter((row) => row.classification === "at_risk" || row.classification === "critical")
    .sort((a, b) => a.health - b.health);

  const overdueMaintenance = maintenance.filter((m) => isMaintenanceOverdue(m, now)).length;

  return {
    healthDistribution,
    statusDistribution,
    severityDistribution,
    categoryDistribution,
    incidentTrend: trend,
    maintenanceStatusDistribution,
    maintenanceTypeDistribution,
    maintenanceCompletionRate,
    maintenanceByEquipment,
    attentionEquipment,
    totals: {
      equipment: equipment.length,
      incidents: filteredIncidents.length,
      openIncidents: filteredIncidents.filter((i) => i.status !== "resolved").length,
      maintenance: filteredMaintenance.length,
      overdueMaintenance,
    },
  };
}

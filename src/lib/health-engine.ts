// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Health Engine
// Deterministic, explainable equipment health scoring (0–100).
// Health scores are heuristic operational indicators, NOT real
// sensor measurements.
// ═══════════════════════════════════════════════════════════════

import type {
  Equipment,
  HealthClassification,
  HealthDeduction,
  HealthResult,
  Incident,
  Maintenance,
} from "@/types";
import { SEVERITY_POINTS } from "@/types";
import { isMaintenanceOverdue } from "./maintenance-engine";
import { countRecurringIncidents, DEFAULT_RECURRENCE_WINDOW_DAYS } from "./recurrence-engine";

const OVERDUE_MAINTENANCE_DEDUCTION = 15;
const RECURRING_ISSUE_DEDUCTION = 10;

export function classifyHealth(score: number): HealthClassification {
  if (score >= 85) return "healthy";
  if (score >= 70) return "attention";
  if (score >= 40) return "at_risk";
  return "critical";
}

/**
 * Calculate an explainable health score for one equipment unit.
 *
 * Rules (deterministic):
 *  - Start at 100.
 *  - Every unresolved (open / investigating / in progress) incident
 *    deducts points by its severity (each incident counted once).
 *  - Overdue maintenance deducts 15 once, regardless of task count.
 *  - A recurring incident pattern (3+ same-category incidents inside
 *    the analysis window) deducts 10 once.
 *  - The final score is clamped to 0–100.
 */
export function calculateEquipmentHealth(
  equipment: Equipment,
  incidents: Incident[],
  maintenance: Maintenance[],
  now: Date = new Date(),
  windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS
): HealthResult {
  const deductions: HealthDeduction[] = [];
  let score = 100;

  const related = incidents.filter((i) => i.equipmentId === equipment.id);
  const openIncidents = related.filter((i) => i.status !== "resolved");

  for (const incident of openIncidents) {
    const points = SEVERITY_POINTS[incident.severity];
    score -= points;
    deductions.push({
      label: `Open ${incident.severity} incident`,
      points: -points,
      description: `“${incident.title}” is unresolved (${incident.status.replace("_", " ")}).`,
    });
  }

  const overdueTasks = maintenance.filter(
    (m) => m.equipmentId === equipment.id && isMaintenanceOverdue(m, now)
  );
  if (overdueTasks.length > 0) {
    score -= OVERDUE_MAINTENANCE_DEDUCTION;
    deductions.push({
      label: "Overdue maintenance",
      points: -OVERDUE_MAINTENANCE_DEDUCTION,
      description:
        overdueTasks.length === 1
          ? `1 maintenance task is past its due date (“${overdueTasks[0].title}”).`
          : `${overdueTasks.length} maintenance tasks are past their due dates.`,
    });
  }

  const recurringCount = countRecurringIncidents(
    incidents,
    equipment.id,
    windowDays,
    now
  );
  if (recurringCount >= 3) {
    score -= RECURRING_ISSUE_DEDUCTION;
    deductions.push({
      label: "Repeated incident pattern",
      points: -RECURRING_ISSUE_DEDUCTION,
      description: `${recurringCount} similar incidents of the same category occurred within the last ${windowDays} days.`,
    });
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  return {
    equipmentId: equipment.id,
    score: clamped,
    classification: classifyHealth(clamped),
    deductions,
  };
}

/** Calculate health scores for a whole fleet. */
export function calculateAllEquipmentHealth(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[],
  now: Date = new Date()
): Map<string, HealthResult> {
  const map = new Map<string, HealthResult>();
  for (const unit of equipment) {
    map.set(unit.id, calculateEquipmentHealth(unit, incidents, maintenance, now));
  }
  return map;
}

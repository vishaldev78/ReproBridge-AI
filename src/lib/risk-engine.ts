// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Risk Intelligence Engine
// Deterministic, explainable risk assessment.
//
// IMPORTANT POSITIONING: risk assessment is a heuristic operational
// indicator derived from stored records. It is NOT a machine-failure
// prediction and never guarantees that a failure will occur.
// ═══════════════════════════════════════════════════════════════

import type {
  Equipment,
  Incident,
  Maintenance,
  RiskAssessment,
  RiskLevel,
} from "@/types";
import { SEVERITY_POINTS } from "@/types";
import { isMaintenanceOverdue } from "./maintenance-engine";
import { countRecurringIncidents, DEFAULT_RECURRENCE_WINDOW_DAYS } from "./recurrence-engine";

const OVERDUE_MAINTENANCE_POINTS = 15;
const RECURRING_ISSUE_POINTS = 10;
const CRITICAL_STATUS_POINTS = 20;

export function classifyRisk(score: number): RiskLevel {
  if (score >= 70) return "critical";
  if (score >= 40) return "high";
  if (score >= 20) return "medium";
  return "low";
}

/**
 * Analyze operational risk for one equipment unit.
 *
 * Scoring (deterministic, capped at 100):
 *  - each unresolved incident adds points by severity
 *  - overdue maintenance +15 (once)
 *  - recurring incident pattern +10 (once)
 *  - critical operational status +20
 */
export function analyzeEquipmentRisk(
  equipment: Equipment,
  incidents: Incident[],
  maintenance: Maintenance[],
  now: Date = new Date(),
  windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS
): RiskAssessment {
  const reasons: string[] = [];
  const recommendations: string[] = [];
  let score = 0;

  const related = incidents.filter((i) => i.equipmentId === equipment.id);
  const openIncidents = related.filter((i) => i.status !== "resolved");

  // Highest-severity first for readable reasons
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
  const sortedOpen = [...openIncidents].sort(
    (a, b) => severityRank[a.severity] - severityRank[b.severity]
  );

  for (const incident of sortedOpen) {
    score += SEVERITY_POINTS[incident.severity];
  }
  if (sortedOpen.length > 0) {
    const counts = sortedOpen.reduce<Record<string, number>>((acc, i) => {
      acc[i.severity] = (acc[i.severity] ?? 0) + 1;
      return acc;
    }, {});
    const summary = (Object.entries(counts) as [string, number][])
      .sort((a, b) => severityRank[a[0] as keyof typeof severityRank] - severityRank[b[0] as keyof typeof severityRank])
      .map(([sev, n]) => `${n} ${sev}-severity`)
      .join(", ");
    reasons.push(
      `${sortedOpen.length} unresolved incident${sortedOpen.length === 1 ? "" : "s"} (${summary}).`
    );
    recommendations.push("Review and prioritize the unresolved incidents.");
    const worst = sortedOpen[0];
    if (worst.severity === "critical" || worst.severity === "high") {
      recommendations.push(
        `Assign an operator to investigate the ${worst.severity}-severity issue “${worst.title}”.`
      );
    }
  }

  const overdueTasks = maintenance.filter(
    (m) => m.equipmentId === equipment.id && isMaintenanceOverdue(m, now)
  );
  if (overdueTasks.length > 0) {
    score += OVERDUE_MAINTENANCE_POINTS;
    reasons.push(
      overdueTasks.length === 1
        ? "Maintenance is overdue."
        : `${overdueTasks.length} maintenance tasks are overdue.`
    );
    recommendations.push("Schedule the overdue maintenance as soon as possible.");
  }

  const recurringCount = countRecurringIncidents(incidents, equipment.id, windowDays, now);
  if (recurringCount >= 3) {
    score += RECURRING_ISSUE_POINTS;
    reasons.push(
      `Repeated incident pattern detected (${recurringCount} similar incidents in the last ${windowDays} days).`
    );
    recommendations.push(
      "Investigate the recurring issue — review previous maintenance records for an underlying cause."
    );
  }

  if (equipment.operationalStatus === "critical") {
    score += CRITICAL_STATUS_POINTS;
    reasons.push("Equipment is currently flagged with critical operational status.");
    recommendations.push("Consider pausing operation until the unit is inspected.");
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const riskLevel = classifyRisk(clamped);

  if (recommendations.length === 0) {
    recommendations.push("No immediate action required — continue routine monitoring.");
  }

  return {
    equipmentId: equipment.id,
    riskLevel,
    riskScore: clamped,
    reasons,
    recommendations,
    assessedAt: now.toISOString(),
  };
}

/** Analyze risk for a whole fleet. */
export function analyzeAllEquipmentRisk(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[],
  now: Date = new Date()
): Map<string, RiskAssessment> {
  const map = new Map<string, RiskAssessment>();
  for (const unit of equipment) {
    map.set(unit.id, analyzeEquipmentRisk(unit, incidents, maintenance, now));
  }
  return map;
}

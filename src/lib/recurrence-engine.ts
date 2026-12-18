// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Recurrence Engine
// Detects repeated incidents of the same category on the same
// equipment within a configurable analysis window.
// ═══════════════════════════════════════════════════════════════

import type { Equipment, Incident, IncidentCategory, RecurringPattern } from "@/types";

export const RECURRENCE_THRESHOLD = 3; // 3+ matching incidents trigger an alert
export const DEFAULT_RECURRENCE_WINDOW_DAYS = 30;

/**
 * Detect recurring incident patterns across all equipment.
 * Groups incidents by (equipmentId, category) within the window.
 */
export function detectRecurringIncidents(
  incidents: Incident[],
  equipment: Equipment[],
  windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS,
  now: Date = new Date()
): RecurringPattern[] {
  const windowStart = now.getTime() - windowDays * 24 * 60 * 60 * 1000;
  const nameById = new Map(equipment.map((e) => [e.id, e.name]));

  const groups = new Map<string, Incident[]>();
  for (const incident of incidents) {
    let ts: number;
    try {
      ts = new Date(incident.createdAt).getTime();
    } catch {
      continue;
    }
    if (Number.isNaN(ts) || ts < windowStart) continue;
    const key = `${incident.equipmentId}__${incident.category}`;
    const bucket = groups.get(key) ?? [];
    bucket.push(incident);
    groups.set(key, bucket);
  }

  const patterns: RecurringPattern[] = [];
  for (const [key, bucket] of groups) {
    if (bucket.length < RECURRENCE_THRESHOLD) continue;
    const [equipmentId, category] = key.split("__") as [string, IncidentCategory];
    const sorted = [...bucket].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    patterns.push({
      equipmentId,
      equipmentName: nameById.get(equipmentId) ?? "Unknown Equipment",
      category,
      count: sorted.length,
      incidentIds: sorted.map((i) => i.id),
      windowDays,
      firstAt: sorted[0].createdAt,
      lastAt: sorted[sorted.length - 1].createdAt,
      recommendation: `Review maintenance history and inspect this equipment for a repeated ${category.replace("_", " ")} problem.`,
    });
  }

  return patterns.sort(
    (a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt)
  );
}

/**
 * Number of incidents belonging to any recurring pattern on one
 * piece of equipment (used by the health engine — each incident in
 * a pattern is counted once here).
 */
export function countRecurringIncidents(
  incidents: Incident[],
  equipmentId: string,
  windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS,
  now: Date = new Date()
): number {
  const windowStart = now.getTime() - windowDays * 24 * 60 * 60 * 1000;
  const groups = new Map<string, Incident[]>();
  for (const incident of incidents) {
    if (incident.equipmentId !== equipmentId) continue;
    let ts: number;
    try {
      ts = new Date(incident.createdAt).getTime();
    } catch {
      continue;
    }
    if (Number.isNaN(ts) || ts < windowStart) continue;
    const key = incident.category;
    const bucket = groups.get(key) ?? [];
    bucket.push(incident);
    groups.set(key, bucket);
  }
  let recurring = 0;
  for (const bucket of groups.values()) {
    if (bucket.length >= RECURRENCE_THRESHOLD) recurring += bucket.length;
  }
  return recurring;
}

/** True when the given equipment has at least one recurring pattern. */
export function hasRecurringPattern(
  incidents: Incident[],
  equipmentId: string,
  windowDays: number = DEFAULT_RECURRENCE_WINDOW_DAYS,
  now: Date = new Date()
): boolean {
  return countRecurringIncidents(incidents, equipmentId, windowDays, now) > 0;
}

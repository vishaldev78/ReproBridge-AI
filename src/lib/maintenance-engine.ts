// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Maintenance Engine
// Identifies overdue / upcoming maintenance and tracks history.
// ═══════════════════════════════════════════════════════════════

import type { Maintenance, MaintenanceStatus } from "@/types";
import { isBefore, startOfDay, parseISO } from "date-fns";

/**
 * A task is overdue when it is NOT completed and its due date is
 * before today (start-of-day comparison).
 */
export function isMaintenanceOverdue(task: Maintenance, now: Date = new Date()): boolean {
  if (task.status === "completed") return false;
  try {
    const due = startOfDay(parseISO(task.dueDate));
    return isBefore(due, startOfDay(now));
  } catch {
    return false;
  }
}

/**
 * Effective status = stored status, except scheduled/in-progress tasks
 * whose due date has passed are surfaced as "overdue".
 */
export function effectiveMaintenanceStatus(
  task: Maintenance,
  now: Date = new Date()
): MaintenanceStatus {
  if (task.status === "scheduled" || task.status === "in_progress") {
    if (isMaintenanceOverdue(task, now)) return "overdue";
  }
  return task.status;
}

export function getOverdueMaintenance(
  tasks: Maintenance[],
  now: Date = new Date()
): Maintenance[] {
  return tasks.filter((t) => isMaintenanceOverdue(t, now));
}

export function getUpcomingMaintenance(
  tasks: Maintenance[],
  days: number,
  now: Date = new Date()
): Maintenance[] {
  const horizon = startOfDay(now).getTime() + days * 24 * 60 * 60 * 1000;
  return tasks.filter((t) => {
    if (t.status === "completed") return false;
    try {
      const due = startOfDay(parseISO(t.dueDate)).getTime();
      return due >= startOfDay(now).getTime() && due <= horizon;
    } catch {
      return false;
    }
  });
}

export function getCompletedMaintenance(tasks: Maintenance[]): Maintenance[] {
  return tasks
    .filter((t) => t.status === "completed")
    .sort((a, b) => (b.completionDate ?? "").localeCompare(a.completionDate ?? ""));
}

export function countByStatus(tasks: Maintenance[]): Record<MaintenanceStatus, number> {
  const counts: Record<MaintenanceStatus, number> = {
    scheduled: 0,
    in_progress: 0,
    completed: 0,
    overdue: 0,
  };
  for (const t of tasks) counts[effectiveMaintenanceStatus(t)] += 1;
  return counts;
}

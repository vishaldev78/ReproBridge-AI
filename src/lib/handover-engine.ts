// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Handover Engine
// Builds structured shift handover reports from actual stored
// records and supervisor notes. The generator never invents
// operational information.
// ═══════════════════════════════════════════════════════════════

import type {
  Equipment,
  Incident,
  Maintenance,
  RiskAssessment,
  ShiftDetails,
} from "@/types";
import {
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_TYPE_LABELS,
  EQUIPMENT_STATUS_LABELS,
} from "@/types";
import { format } from "date-fns";
import { isMaintenanceOverdue, effectiveMaintenanceStatus } from "./maintenance-engine";

export interface HandoverSection {
  title: string;
  lines: string[];
}

export interface HandoverReport {
  summary: string; // full formatted text report
  sections: HandoverSection[];
}

function safeDate(iso: string | undefined, pattern = "MMM d, HH:mm"): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return format(d, pattern);
  } catch {
    return "—";
  }
}

export function generateHandoverReport(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[],
  shift: ShiftDetails,
  riskById: Map<string, RiskAssessment>
): HandoverReport {
  const equipmentName = (id: string) =>
    equipment.find((e) => e.id === id)?.name ?? "Unknown Equipment";

  const unresolved = incidents
    .filter((i) => i.status !== "resolved")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const criticalIncidents = unresolved.filter(
    (i) => i.severity === "critical" || i.severity === "high"
  );
  const attentionEquipment = equipment.filter(
    (e) =>
      e.operationalStatus === "warning" ||
      e.operationalStatus === "critical" ||
      e.operationalStatus === "maintenance" ||
      e.operationalStatus === "offline"
  );
  const overdueTasks = maintenance.filter((m) => isMaintenanceOverdue(m));
  const pendingTasks = maintenance.filter((m) =>
    ["scheduled", "in_progress"].includes(effectiveMaintenanceStatus(m))
  );
  const completedDuringWindow = maintenance.filter((m) => m.status === "completed");

  const statusCounts = equipment.reduce<Record<string, number>>((acc, e) => {
    acc[e.operationalStatus] = (acc[e.operationalStatus] ?? 0) + 1;
    return acc;
  }, {});
  const statusLine = (Object.entries(statusCounts) as [string, number][])
    .map(([status, n]) => `${n} ${EQUIPMENT_STATUS_LABELS[status as keyof typeof EQUIPMENT_STATUS_LABELS] ?? status}`)
    .join(" · ") || "No equipment registered";

  // High-risk equipment from risk assessments
  const highRisk = equipment
    .map((e) => ({ unit: e, risk: riskById.get(e.id) }))
    .filter((r) => r.risk && (r.risk.riskLevel === "high" || r.risk.riskLevel === "critical"));

  const sections: HandoverSection[] = [
    {
      title: "1. Shift Overview",
      lines: [
        `Shift window: ${safeDate(shift.shiftStart)} → ${safeDate(shift.shiftEnd)}`,
        `Outgoing supervisor: ${shift.outgoingSupervisor || "—"}`,
        `Incoming supervisor: ${shift.incomingSupervisor || "—"}`,
        `Equipment monitored: ${equipment.length} (${statusLine})`,
        `Unresolved incidents: ${unresolved.length} (critical/high: ${criticalIncidents.length})`,
        `Overdue maintenance tasks: ${overdueTasks.length}`,
        `Pending maintenance tasks: ${pendingTasks.length}`,
      ],
    },
    {
      title: "2. Equipment Status",
      lines:
        attentionEquipment.length === 0
          ? ["All registered equipment is currently running normally."]
          : attentionEquipment.map(
              (e) =>
                `• ${e.name} (${e.location}) — ${EQUIPMENT_STATUS_LABELS[e.operationalStatus]}`
            ),
    },
    {
      title: "3. Critical Incidents",
      lines:
        criticalIncidents.length === 0
          ? ["No critical or high-severity incidents are open."]
          : criticalIncidents.map(
              (i) =>
                `• [${i.severity.toUpperCase()}] ${i.title} — ${equipmentName(i.equipmentId)} (${INCIDENT_CATEGORY_LABELS[i.category]}, reported ${safeDate(i.createdAt, "MMM d")}, ${INCIDENT_STATUS_LABELS[i.status]})`
            ),
    },
    {
      title: "4. Unresolved Incidents",
      lines:
        unresolved.length === 0
          ? ["No unresolved incidents. All recorded incidents have been resolved."]
          : unresolved.map(
              (i) =>
                `• ${i.title} — ${equipmentName(i.equipmentId)} (${INCIDENT_CATEGORY_LABELS[i.category]}, ${INCIDENT_STATUS_LABELS[i.status]}, assigned: ${i.assignedTo || "unassigned"})`
            ),
    },
    {
      title: "5. Maintenance Activities",
      lines:
        completedDuringWindow.length === 0 && pendingTasks.length === 0
          ? ["No maintenance activities recorded."]
          : [
              ...completedDuringWindow.map(
                (m) =>
                  `• Completed: ${m.title} — ${equipmentName(m.equipmentId)} (${MAINTENANCE_TYPE_LABELS[m.type]}${m.completionDate ? `, completed ${safeDate(m.completionDate, "MMM d")}` : ""})`
              ),
              ...pendingTasks.map(
                (m) =>
                  `• Pending: ${m.title} — ${equipmentName(m.equipmentId)} (${MAINTENANCE_TYPE_LABELS[m.type]}, due ${safeDate(m.dueDate, "MMM d")}, ${MAINTENANCE_STATUS_LABELS[effectiveMaintenanceStatus(m)]}, assigned: ${m.assignedTo || "unassigned"})`
              ),
            ],
    },
    {
      title: "6. Overdue Work",
      lines:
        overdueTasks.length === 0
          ? ["No overdue maintenance tasks."]
          : overdueTasks.map(
              (m) =>
                `• OVERDUE: ${m.title} — ${equipmentName(m.equipmentId)} (was due ${safeDate(m.dueDate, "MMM d")}, assigned: ${m.assignedTo || "unassigned"}, priority: ${m.priority})`
            ),
    },
    {
      title: "7. Production Notes",
      lines: shift.productionNotes.trim()
        ? shift.productionNotes.trim().split("\n").map((l) => `• ${l}`)
        : ["No production notes provided for this shift."],
    },
    {
      title: "8. Safety Observations",
      lines: shift.safetyNotes.trim()
        ? shift.safetyNotes.trim().split("\n").map((l) => `• ${l}`)
        : ["No safety observations recorded for this shift."],
    },
    {
      title: "9. Incoming Shift Action Items",
      lines: buildActionItems(
        criticalIncidents.length,
        unresolved.length,
        overdueTasks.length,
        pendingTasks.length,
        highRisk.map((r) => r.unit.name)
      ),
    },
  ];

  if (shift.observations.trim()) {
    sections.push({
      title: "10. Additional Observations",
      lines: shift.observations.trim().split("\n").map((l) => `• ${l}`),
    });
  }

  const divider = "─".repeat(56);
  const header = [
    "╔══════════════════════════════════════════════════╗",
    "║        NIGHTWATCH — SHIFT HANDOVER REPORT        ║",
    "╚══════════════════════════════════════════════════╝",
    `Generated: ${format(new Date(), "MMM d, yyyy HH:mm")}`,
  ].join("\n");

  const body = sections
    .map((s) => `${s.title}\n${divider}\n${s.lines.join("\n")}`)
    .join("\n\n");

  const footer = [
    divider,
    "Assessment note: risk and health indicators are heuristic",
    "operational signals based on recorded data — they are not",
    "machine-failure predictions.",
  ].join("\n");

  const summary = `${header}\n\n${body}\n\n${footer}`;

  return { summary, sections };
}

function buildActionItems(
  criticalCount: number,
  unresolvedCount: number,
  overdueCount: number,
  pendingCount: number,
  highRiskNames: string[]
): string[] {
  const items: string[] = [];
  if (criticalCount > 0)
    items.push(`• Review ${criticalCount} critical/high-severity incident${criticalCount === 1 ? "" : "s"} first.`);
  if (overdueCount > 0)
    items.push(`• Close out ${overdueCount} overdue maintenance task${overdueCount === 1 ? "" : "s"}.`);
  if (highRiskNames.length > 0)
    items.push(`• Inspect high-risk equipment: ${highRiskNames.join(", ")}.`);
  if (pendingCount > 0)
    items.push(`• Execute ${pendingCount} pending maintenance task${pendingCount === 1 ? "" : "s"} scheduled for the next shift.`);
  if (unresolvedCount > 0)
    items.push(`• Follow up on ${unresolvedCount} unresolved incident${unresolvedCount === 1 ? "" : "s"}.`);
  if (items.length === 0)
    items.push("• No outstanding action items — steady state across the operation.");
  return items;
}

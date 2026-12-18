// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Demo Data
// Seeded on first launch only. All timestamps are relative to
// "now" so overdue states, trends and recurrence patterns are
// always alive for demos.
// ═══════════════════════════════════════════════════════════════

import type {
  Activity,
  Equipment,
  Handover,
  Incident,
  Maintenance,
} from "@/types";
import { format, subDays, subHours, subMinutes } from "date-fns";

const now = () => new Date();

/** ISO datetime N days ago (optionally with an hour offset). */
function daysAgo(days: number, hour = 8): string {
  const d = subDays(now(), days);
  d.setHours(hour, (days * 17) % 60, 0, 0);
  return d.toISOString();
}

/** ISO datetime a fraction of a day ago (supports decimals). */
function fracDaysAgo(days: number): string {
  const minutes = Math.round(days * 24 * 60);
  return subMinutes(now(), minutes).toISOString();
}

/** yyyy-MM-dd N days ago. */
function dateOnly(days: number): string {
  return format(subDays(now(), days), "yyyy-MM-dd");
}

function dateAhead(days: number): string {
  return format(subDays(now(), -days), "yyyy-MM-dd");
}

function isoAhead(days: number, hour = 6): string {
  const d = subDays(now(), -days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

// ─── Equipment ──────────────────────────────────────────────────

export function buildDemoEquipment(): Equipment[] {
  return [
    {
      id: "eq-compressor-a",
      name: "Industrial Compressor A",
      category: "mechanical",
      manufacturer: "Atlas Copco",
      model: "GA-90 VSD",
      location: "Powerhouse",
      installationDate: "2021-05-14",
      operationalStatus: "warning",
      lastMaintenanceDate: dateOnly(64),
      nextMaintenanceDate: dateOnly(3),
      createdAt: daysAgo(120, 9),
      updatedAt: fracDaysAgo(1.2),
    },
    {
      id: "eq-packaging-02",
      name: "Packaging Machine 02",
      category: "packaging",
      manufacturer: "Bosch",
      model: "Sigpack TT",
      location: "Packaging Line B",
      installationDate: "2022-02-03",
      operationalStatus: "warning",
      lastMaintenanceDate: dateOnly(31),
      nextMaintenanceDate: dateOnly(1),
      createdAt: daysAgo(118, 10),
      updatedAt: fracDaysAgo(2.4),
    },
    {
      id: "eq-hydraulic-01",
      name: "Hydraulic Press 01",
      category: "mechanical",
      manufacturer: "Schuler",
      model: "MSD2-600",
      location: "Assembly Hall A",
      installationDate: "2020-11-22",
      operationalStatus: "critical",
      lastMaintenanceDate: dateOnly(40),
      nextMaintenanceDate: dateAhead(1),
      createdAt: daysAgo(116, 11),
      updatedAt: fracDaysAgo(0.6),
    },
    {
      id: "eq-conveyor-01",
      name: "Conveyor Belt System",
      category: "production",
      manufacturer: "Interroll",
      model: "BM-3700",
      location: "Assembly Hall A",
      installationDate: "2021-08-30",
      operationalStatus: "running",
      lastMaintenanceDate: dateOnly(20),
      nextMaintenanceDate: dateAhead(6),
      createdAt: daysAgo(114, 9),
      updatedAt: daysAgo(6, 14),
    },
    {
      id: "eq-cnc-01",
      name: "CNC Milling Machine",
      category: "production",
      manufacturer: "Haas",
      model: "VF-4",
      location: "Assembly Hall A",
      installationDate: "2023-01-17",
      operationalStatus: "running",
      lastMaintenanceDate: dateOnly(10),
      nextMaintenanceDate: dateAhead(25),
      createdAt: daysAgo(110, 10),
      updatedAt: daysAgo(10, 15),
    },
    {
      id: "eq-cooling-tower",
      name: "Cooling Tower Unit 3",
      category: "cooling",
      manufacturer: "Baltimore Aircoil",
      model: "VXT-25C",
      location: "Powerhouse",
      installationDate: "2019-06-11",
      operationalStatus: "maintenance",
      lastMaintenanceDate: dateOnly(7),
      nextMaintenanceDate: dateAhead(2),
      createdAt: daysAgo(108, 12),
      updatedAt: fracDaysAgo(3.1),
    },
    {
      id: "eq-injection-03",
      name: "Injection Molder 03",
      category: "production",
      manufacturer: "Engel",
      model: "Duo 350",
      location: "Assembly Hall A",
      installationDate: "2022-09-05",
      operationalStatus: "running",
      lastMaintenanceDate: dateOnly(5),
      nextMaintenanceDate: dateAhead(38),
      createdAt: daysAgo(104, 9),
      updatedAt: daysAgo(5, 16),
    },
    {
      id: "eq-boiler-b2",
      name: "Steam Boiler B2",
      category: "mechanical",
      manufacturer: "Cleaver-Brooks",
      model: "CBEX-200",
      location: "Powerhouse",
      installationDate: "2020-03-19",
      operationalStatus: "running",
      lastMaintenanceDate: dateOnly(52),
      nextMaintenanceDate: dateAhead(10),
      createdAt: daysAgo(100, 10),
      updatedAt: daysAgo(4, 13),
    },
    {
      id: "eq-charger-station",
      name: "Forklift Charger Station",
      category: "electrical",
      manufacturer: "Priest Electric",
      model: "PPE-2400",
      location: "Cold Storage",
      installationDate: "2021-12-08",
      operationalStatus: "offline",
      lastMaintenanceDate: dateOnly(90),
      nextMaintenanceDate: dateAhead(3),
      createdAt: daysAgo(96, 11),
      updatedAt: fracDaysAgo(6.2),
    },
    {
      id: "eq-welding-arm",
      name: "Robotic Welding Arm",
      category: "production",
      manufacturer: "Fanuc",
      model: "ArcMate 120iD",
      location: "Assembly Hall A",
      installationDate: "2023-04-27",
      operationalStatus: "warning",
      lastMaintenanceDate: dateOnly(15),
      nextMaintenanceDate: dateAhead(1),
      createdAt: daysAgo(92, 9),
      updatedAt: fracDaysAgo(2.1),
    },
  ];
}

// ─── Incidents ──────────────────────────────────────────────────

export function buildDemoIncidents(): Incident[] {
  return [
    {
      id: "inc-001",
      equipmentId: "eq-compressor-a",
      title: "Compressor discharge temperature above threshold",
      description:
        "Discharge temperature reached 106°C during the afternoon run, exceeding the 95°C operating threshold. Unit auto-throttled twice. Suspect fouled intercooler or low oil level.",
      category: "overheating",
      severity: "high",
      status: "open",
      reportedBy: "S. Patel",
      assignedTo: "R. Sharma",
      createdAt: fracDaysAgo(1.1),
      updatedAt: fracDaysAgo(1.1),
    },
    {
      id: "inc-002",
      equipmentId: "eq-compressor-a",
      title: "Abnormal pressure drop in main air line",
      description:
        "Line pressure drops from 7.2 bar to 6.1 bar within 20 minutes while demand is stable. Possible leak downstream of the receiver or failing minimum pressure valve.",
      category: "mechanical_failure",
      severity: "medium",
      status: "investigating",
      reportedBy: "J. Reyes",
      assignedTo: "R. Sharma",
      createdAt: fracDaysAgo(5.2),
      updatedAt: fracDaysAgo(3.9),
    },
    {
      id: "inc-003",
      equipmentId: "eq-compressor-a",
      title: "Oil seepage near compressor gasket",
      description:
        "Minor oil seepage observed around the crankcase gasket during rounds. Wiped and monitored, no growth over 48h.",
      category: "leakage",
      severity: "low",
      status: "resolved",
      reportedBy: "S. Patel",
      assignedTo: "T. Nguyen",
      resolutionNotes:
        "Re-torqued gasket bolts to spec, cleaned surface, confirmed dry after 48-hour watch. No further seepage.",
      createdAt: daysAgo(12, 9),
      updatedAt: daysAgo(10, 15),
      resolvedAt: daysAgo(10, 15),
    },
    {
      id: "inc-004",
      equipmentId: "eq-packaging-02",
      title: "Film feed roller seizing during shift",
      description:
        "Feed roller seized twice during the evening run, causing film breaks and ~18 minutes of downtime each time. Roller surface shows scoring.",
      category: "mechanical_failure",
      severity: "medium",
      status: "open",
      reportedBy: "M. Okafor",
      assignedTo: "D. Ferreira",
      createdAt: fracDaysAgo(2.2),
      updatedAt: fracDaysAgo(2.2),
    },
    {
      id: "inc-005",
      equipmentId: "eq-packaging-02",
      title: "Film feed roller jammed on start-up",
      description:
        "Roller jammed at start-up, cleared manually after 6 minutes. Same roller section as previous week's fault.",
      category: "mechanical_failure",
      severity: "low",
      status: "resolved",
      reportedBy: "A. Kaur",
      assignedTo: "D. Ferreira",
      resolutionNotes: "Cleared jam, cleaned film dust accumulation, lubricated roller bearings.",
      createdAt: daysAgo(9, 6),
      updatedAt: daysAgo(9, 11),
      resolvedAt: daysAgo(9, 11),
    },
    {
      id: "inc-006",
      equipmentId: "eq-packaging-02",
      title: "Roller assembly misalignment alarm",
      description:
        "Alignment alarm triggered during morning shift. Re-aligned roller assembly and verified with test run.",
      category: "mechanical_failure",
      severity: "low",
      status: "resolved",
      reportedBy: "M. Okafor",
      assignedTo: "D. Ferreira",
      resolutionNotes: "Re-aligned assembly, added shim 0.2mm, test run clean for 2 hours.",
      createdAt: daysAgo(20, 7),
      updatedAt: daysAgo(20, 13),
      resolvedAt: daysAgo(20, 13),
    },
    {
      id: "inc-007",
      equipmentId: "eq-packaging-02",
      title: "Label applicator timing timeout",
      description:
        "Label applicator timed out intermittently (4 times during shift). Re-synced encoder and cleaned sensor lens.",
      category: "production_issue",
      severity: "low",
      status: "resolved",
      reportedBy: "A. Kaur",
      assignedTo: "T. Nguyen",
      resolutionNotes: "Encoder re-synced, sensor cleaned, 0 timeouts over following shift.",
      createdAt: daysAgo(16, 10),
      updatedAt: daysAgo(16, 14),
      resolvedAt: daysAgo(16, 14),
    },
    {
      id: "inc-008",
      equipmentId: "eq-hydraulic-01",
      title: "Sudden hydraulic pressure loss — press stopped mid-cycle",
      description:
        "Main press lost hydraulic pressure at 178 bar and halted mid-cycle with workpiece clamped. Emergency release used. Suspect pump cavitation or cracked pressure hose. PRODUCTION STOPPED on this line.",
      category: "mechanical_failure",
      severity: "critical",
      status: "open",
      reportedBy: "J. Reyes",
      assignedTo: "R. Sharma",
      createdAt: fracDaysAgo(0.55),
      updatedAt: fracDaysAgo(0.55),
    },
    {
      id: "inc-009",
      equipmentId: "eq-hydraulic-01",
      title: "Safety guard interlock intermittent",
      description:
        "Guard interlock occasionally fails to register closed state (3 occurrences). Machine refuses to cycle. Fail-safe behavior is correct but production is interrupted.",
      category: "safety_issue",
      severity: "high",
      status: "investigating",
      reportedBy: "M. Okafor",
      assignedTo: "A. Kaur",
      createdAt: fracDaysAgo(3.3),
      updatedAt: fracDaysAgo(1.8),
    },
    {
      id: "inc-010",
      equipmentId: "eq-boiler-b2",
      title: "Pressure sensor readings erratic",
      description:
        "Drum pressure sensor output oscillates ±0.4 bar every few minutes. Water level and firing rate unaffected. Suspect sensor drift or loose terminal.",
      category: "electrical_failure",
      severity: "low",
      status: "open",
      reportedBy: "S. Patel",
      assignedTo: "T. Nguyen",
      createdAt: fracDaysAgo(4.4),
      updatedAt: fracDaysAgo(4.4),
    },
    {
      id: "inc-011",
      equipmentId: "eq-charger-station",
      title: "Charger bay 2 not delivering current",
      description:
        "Bay 2 shows 0A output with forklift connected. Bay 1 and 3 normal. Breaker tests fine. Suspect rectifier module failure. Bay isolated and tagged.",
      category: "electrical_failure",
      severity: "low",
      status: "open",
      reportedBy: "K. Adeyemi",
      assignedTo: "A. Kaur",
      createdAt: fracDaysAgo(6.5),
      updatedAt: fracDaysAgo(6.5),
    },
    {
      id: "inc-012",
      equipmentId: "eq-welding-arm",
      title: "Excessive vibration during weld cycle",
      description:
        "Axis 3 shows elevated vibration amplitude during long seam welds, seam quality still within tolerance. Possibly loose mounting bolt or damping mount degradation.",
      category: "vibration",
      severity: "medium",
      status: "open",
      reportedBy: "J. Reyes",
      assignedTo: "R. Sharma",
      createdAt: fracDaysAgo(2.7),
      updatedAt: fracDaysAgo(2.7),
    },
    {
      id: "inc-013",
      equipmentId: "eq-conveyor-01",
      title: "Belt tracking drift on section 3",
      description:
        "Belt drifted toward the drive side on section 3, tripping edge sensor twice. Adjusted tracking rollers.",
      category: "mechanical_failure",
      severity: "low",
      status: "resolved",
      reportedBy: "M. Okafor",
      assignedTo: "D. Ferreira",
      resolutionNotes: "Tracking adjusted, rollers re-seated, monitored for full shift without drift.",
      createdAt: daysAgo(25, 8),
      updatedAt: daysAgo(25, 12),
      resolvedAt: daysAgo(25, 12),
    },
    {
      id: "inc-014",
      equipmentId: "eq-cooling-tower",
      title: "Fan bearing noise on tower 3",
      description:
        "Audible bearing noise from fan 2, vibration reading trending up over 5 days. Tower running at reduced speed pending bearing replacement.",
      category: "vibration",
      severity: "medium",
      status: "in_progress",
      reportedBy: "S. Patel",
      assignedTo: "D. Ferreira",
      createdAt: fracDaysAgo(7.6),
      updatedAt: fracDaysAgo(2.9),
    },
    {
      id: "inc-015",
      equipmentId: "eq-cnc-01",
      title: "Coolant pump flow restriction",
      description:
        "Coolant flow dropped below setpoint, chip evacuation affected. Found sediment clog in pump intake screen.",
      category: "leakage",
      severity: "low",
      status: "resolved",
      reportedBy: "A. Kaur",
      assignedTo: "T. Nguyen",
      resolutionNotes: "Screen cleaned, coolant topped up and concentration corrected to 8%.",
      createdAt: daysAgo(28, 9),
      updatedAt: daysAgo(28, 11),
      resolvedAt: daysAgo(28, 11),
    },
    {
      id: "inc-016",
      equipmentId: "eq-cnc-01",
      title: "Tool changer hesitation on carousel index",
      description:
        "ATC carousel occasionally hesitates before indexing (~1.5s delay, 6 occurrences). No misloads yet. Suspect air pressure fluctuation or guide rail wear.",
      category: "mechanical_failure",
      severity: "medium",
      status: "investigating",
      reportedBy: "J. Reyes",
      assignedTo: "R. Sharma",
      createdAt: fracDaysAgo(8.1),
      updatedAt: fracDaysAgo(4.7),
    },
  ];
}

// ─── Maintenance ────────────────────────────────────────────────

export function buildDemoMaintenance(): Maintenance[] {
  return [
    {
      id: "mnt-001",
      equipmentId: "eq-compressor-a",
      title: "Quarterly compressor overhaul",
      description:
        "Full quarterly service: oil and filter change, intercooler inspection, valve check, vibration baseline.",
      type: "preventive",
      priority: "critical",
      assignedTo: "R. Sharma",
      dueDate: dateOnly(3),
      status: "scheduled",
      notes: "",
      createdAt: daysAgo(70, 9),
      updatedAt: daysAgo(70, 9),
    },
    {
      id: "mnt-002",
      equipmentId: "eq-packaging-02",
      title: "Replace film feed roller assembly",
      description:
        "Replace scored feed roller assembly and bearings; inspect drive belt tension while disassembled.",
      type: "corrective",
      priority: "high",
      assignedTo: "D. Ferreira",
      dueDate: dateOnly(1),
      status: "in_progress",
      notes: "Parts received, teardown started during night shift.",
      createdAt: fracDaysAgo(2.5),
      updatedAt: fracDaysAgo(0.9),
    },
    {
      id: "mnt-003",
      equipmentId: "eq-hydraulic-01",
      title: "Emergency inspection of hydraulic system",
      description:
        "Inspect pump, pressure hoses and accumulator after sudden pressure loss event. Pressure-test circuit before restart.",
      type: "inspection",
      priority: "critical",
      assignedTo: "R. Sharma",
      dueDate: dateAhead(1),
      status: "scheduled",
      notes: "",
      createdAt: fracDaysAgo(0.6),
      updatedAt: fracDaysAgo(0.6),
    },
    {
      id: "mnt-004",
      equipmentId: "eq-cooling-tower",
      title: "Fan bearing replacement (fan 2)",
      description:
        "Replace noisy fan bearing, verify balance, re-grease adjacent fans.",
      type: "corrective",
      priority: "high",
      assignedTo: "D. Ferreira",
      dueDate: dateAhead(2),
      status: "in_progress",
      notes: "Tower at reduced speed until replacement is complete.",
      createdAt: fracDaysAgo(3.2),
      updatedAt: fracDaysAgo(1.1),
    },
    {
      id: "mnt-005",
      equipmentId: "eq-boiler-b2",
      title: "Annual boiler certification inspection",
      description:
        "Statutory annual inspection: safety valves, drum internals, controls verification.",
      type: "inspection",
      priority: "medium",
      assignedTo: "T. Nguyen",
      dueDate: dateAhead(10),
      status: "scheduled",
      notes: "",
      createdAt: daysAgo(30, 10),
      updatedAt: daysAgo(30, 10),
    },
    {
      id: "mnt-006",
      equipmentId: "eq-conveyor-01",
      title: "Monthly belt alignment check",
      description: "Routine alignment check across all sections, re-tension as needed.",
      type: "preventive",
      priority: "low",
      assignedTo: "D. Ferreira",
      dueDate: dateAhead(6),
      status: "scheduled",
      notes: "",
      createdAt: daysAgo(24, 9),
      updatedAt: daysAgo(24, 9),
    },
    {
      id: "mnt-007",
      equipmentId: "eq-cnc-01",
      title: "Spindle lubrication service",
      description: "Grease spindle bearings, check runout, verify coolant concentration.",
      type: "preventive",
      priority: "medium",
      assignedTo: "T. Nguyen",
      dueDate: dateOnly(10),
      status: "completed",
      completionDate: dateOnly(10),
      notes: "Spindle runout 0.004mm — within spec. Coolant corrected to 8%.",
      createdAt: daysAgo(40, 9),
      updatedAt: daysAgo(10, 16),
    },
    {
      id: "mnt-008",
      equipmentId: "eq-welding-arm",
      title: "Vibration damping mount inspection",
      description:
        "Check axis 3 damping mounts and base bolts after elevated vibration readings.",
      type: "inspection",
      priority: "high",
      assignedTo: "R. Sharma",
      dueDate: dateAhead(1),
      status: "scheduled",
      notes: "",
      createdAt: fracDaysAgo(2.8),
      updatedAt: fracDaysAgo(2.8),
    },
    {
      id: "mnt-009",
      equipmentId: "eq-injection-03",
      title: "Quarterly preventive service",
      description: "Barrel heater inspection, screw pull and clean, hydraulic oil sample.",
      type: "preventive",
      priority: "medium",
      assignedTo: "A. Kaur",
      dueDate: dateOnly(5),
      status: "completed",
      completionDate: dateOnly(5),
      notes: "Heaters within tolerance, screw wear nominal, oil sample sent to lab.",
      createdAt: daysAgo(35, 10),
      updatedAt: daysAgo(5, 15),
    },
    {
      id: "mnt-010",
      equipmentId: "eq-charger-station",
      title: "Charger bay 2 rectifier repair",
      description: "Replace suspected rectifier module in bay 2, load-test all three bays after repair.",
      type: "corrective",
      priority: "high",
      assignedTo: "A. Kaur",
      dueDate: dateAhead(3),
      status: "scheduled",
      notes: "Module on order, ETA in 2 days.",
      createdAt: fracDaysAgo(6.6),
      updatedAt: fracDaysAgo(6.6),
    },
    {
      id: "mnt-011",
      equipmentId: "eq-packaging-02",
      title: "Safety guard sensor calibration",
      description: "Calibrate guard interlock sensors and verify e-stop response times.",
      type: "preventive",
      priority: "low",
      assignedTo: "T. Nguyen",
      dueDate: dateAhead(14),
      status: "scheduled",
      notes: "",
      createdAt: daysAgo(18, 11),
      updatedAt: daysAgo(18, 11),
    },
    {
      id: "mnt-012",
      equipmentId: "eq-compressor-a",
      title: "Air filter replacement",
      description: "Replace inlet air filter elements, log differential pressure.",
      type: "preventive",
      priority: "low",
      assignedTo: "R. Sharma",
      dueDate: dateOnly(18),
      status: "completed",
      completionDate: dateOnly(18),
      notes: "Filters replaced, ΔP back to 1.2 kPa baseline.",
      createdAt: daysAgo(48, 9),
      updatedAt: daysAgo(18, 14),
    },
    {
      id: "mnt-013",
      equipmentId: "eq-hydraulic-01",
      title: "Hydraulic fluid top-up and filter check",
      description: "Top-up reservoir, inspect return filter condition indicator.",
      type: "corrective",
      priority: "medium",
      assignedTo: "A. Kaur",
      dueDate: dateOnly(7),
      status: "completed",
      completionDate: dateOnly(7),
      notes: "Top-up 12L, return filter at 60% life.",
      createdAt: daysAgo(20, 10),
      updatedAt: daysAgo(7, 13),
    },
  ];
}

// ─── Activities (derived from the seeded records) ───────────────

export function buildDemoActivities(
  equipment: Equipment[],
  incidents: Incident[],
  maintenance: Maintenance[]
): Activity[] {
  const equipmentNames = new Map(equipment.map((e) => [e.id, e.name]));
  const rows: Activity[] = [];

  for (const e of equipment) {
    rows.push({
      id: `act-reg-${e.id}`,
      type: "equipment_registered",
      entityType: "equipment",
      entityId: e.id,
      message: `${e.name} registered at ${e.location}.`,
      createdAt: e.createdAt,
    });
  }

  for (const i of incidents) {
    rows.push({
      id: `act-inc-${i.id}`,
      type: "incident_created",
      entityType: "incident",
      entityId: i.id,
      message: `${i.severity.toUpperCase()} incident on ${equipmentNames.get(i.equipmentId) ?? "equipment"}: ${i.title}.`,
      createdAt: i.createdAt,
    });
    if (i.status === "resolved" && i.resolvedAt) {
      rows.push({
        id: `act-res-${i.id}`,
        type: "incident_resolved",
        entityType: "incident",
        entityId: i.id,
        message: `Incident resolved on ${equipmentNames.get(i.equipmentId) ?? "equipment"}: ${i.title}.`,
        createdAt: i.resolvedAt,
      });
    }
  }

  for (const m of maintenance) {
    rows.push({
      id: `act-mnt-${m.id}`,
      type: "maintenance_scheduled",
      entityType: "maintenance",
      entityId: m.id,
      message: `${m.type} maintenance scheduled for ${equipmentNames.get(m.equipmentId) ?? "equipment"}: ${m.title}.`,
      createdAt: m.createdAt,
    });
    if (m.status === "completed" && m.completionDate) {
      rows.push({
        id: `act-mntc-${m.id}`,
        type: "maintenance_completed",
        entityType: "maintenance",
        entityId: m.id,
        message: `Maintenance completed on ${equipmentNames.get(m.equipmentId) ?? "equipment"}: ${m.title}.`,
        createdAt: new Date(m.completionDate).toISOString(),
      });
    }
  }

  rows.push({
    id: "act-risk-compressor",
    type: "risk_alert_generated",
    entityType: "equipment",
    entityId: "eq-compressor-a",
    message: "Risk engine flagged Industrial Compressor A as HIGH risk (overdue overhaul, recurring mechanical issues).",
    createdAt: subHours(now(), 20).toISOString(),
  });
  rows.push({
    id: "act-risk-press",
    type: "risk_alert_generated",
    entityType: "equipment",
    entityId: "eq-hydraulic-01",
    message: "Risk engine flagged Hydraulic Press 01 as CRITICAL risk (critical incident open, production stopped).",
    createdAt: fracDaysAgo(0.56),
  });

  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ─── Sample handover history ────────────────────────────────────

export function buildDemoHandovers(): Handover[] {
  const shiftEnd = subHours(now(), 8);
  const shiftStart = subHours(shiftEnd, 8);
  return [
    {
      id: "hov-001",
      outgoingSupervisor: "E. Vance",
      incomingSupervisor: "K. Adeyemi",
      shiftStart: shiftStart.toISOString(),
      shiftEnd: shiftEnd.toISOString(),
      productionNotes:
        "Line A hit 96% of target output. Injection Molder 03 changeover completed 40 minutes ahead of plan.",
      safetyNotes:
        "Safety walkthrough clear. Hydraulic Press 01 guard interlock reported intermittent — flagged for investigation.",
      observations:
        "Night crew reported increased ambient temperature in the Powerhouse.",
      generatedSummary:
        "Previous shift closed with compressor overhaul overdue and one medium mechanical incident on Packaging Machine 02 resolved. Hydraulic Press 01 interlock issue escalated to maintenance engineering.",
      createdAt: shiftEnd.toISOString(),
    },
  ];
}

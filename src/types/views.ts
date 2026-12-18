// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — View registry (single-page workspace views)
// ═══════════════════════════════════════════════════════════════

export type ViewKey =
  | "dashboard"
  | "equipment"
  | "incidents"
  | "intelligence"
  | "maintenance"
  | "handover"
  | "analytics"
  | "settings";

export const VIEW_TITLES: Record<ViewKey, string> = {
  dashboard: "Command Center",
  equipment: "Equipment Registry",
  incidents: "Incident Management",
  intelligence: "Risk Intelligence",
  maintenance: "Maintenance Operations",
  handover: "Shift Handover",
  analytics: "Operational Analytics",
  settings: "System Settings",
};

export const VIEW_SUBTITLES: Record<ViewKey, string> = {
  dashboard: "Live operational overview of the facility",
  equipment: "Register, monitor and assess factory assets",
  incidents: "Report, investigate and resolve operational incidents",
  intelligence: "Explainable risk assessments and recurring failure detection",
  maintenance: "Schedule, execute and close out maintenance work",
  handover: "Structured, data-driven shift handover reports",
  analytics: "Derived from actual stored records — nothing fabricated",
  settings: "Data backup, import and system information",
};

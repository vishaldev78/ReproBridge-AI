// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Navigation registry
// Single source of truth for sidebar / mobile navigation items.
// ═══════════════════════════════════════════════════════════════

import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Cpu,
  LayoutDashboard,
  Radar,
  Settings,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { ViewKey } from "@/types/views";

export interface NavItem {
  key: ViewKey;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    label: "Command Center",
    icon: LayoutDashboard,
    description: "Live operational overview of the facility",
  },
  {
    key: "equipment",
    label: "Equipment",
    icon: Cpu,
    description: "Register, monitor and assess factory assets",
  },
  {
    key: "incidents",
    label: "Incidents",
    icon: AlertTriangle,
    description: "Report, investigate and resolve operational incidents",
  },
  {
    key: "intelligence",
    label: "Intelligence",
    icon: Radar,
    description: "Explainable risk assessments and recurring failure detection",
  },
  {
    key: "maintenance",
    label: "Maintenance",
    icon: Wrench,
    description: "Schedule, execute and close out maintenance work",
  },
  {
    key: "handover",
    label: "Shift Handover",
    icon: ArrowLeftRight,
    description: "Structured, data-driven shift handover reports",
  },
  {
    key: "analytics",
    label: "Analytics",
    icon: BarChart3,
    description: "Derived from actual stored records — nothing fabricated",
  },
  {
    key: "settings",
    label: "Settings",
    icon: Settings,
    description: "Data backup, import and system information",
  },
];

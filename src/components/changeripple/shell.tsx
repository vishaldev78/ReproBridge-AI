"use client";

import {
  ClipboardCheck,
  FilePlus2,
  FileStack,
  LayoutDashboard,
  PlugZap,
  Settings,
  ShieldAlert,
  Waypoints,
  type LucideIcon,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────
// Shell building blocks for the local preview harness.
// The Forge Custom UI app mirrors this IA (see changeripple-ai/
// frontend). Views not implemented in Phase 1 render an honest
// placeholder — no mock data, no fake success states.
// ─────────────────────────────────────────────────────────────────

export type ViewId =
  | "overview"
  | "changes"
  | "new-change"
  | "impact"
  | "risk"
  | "actions"
  | "integrations"
  | "settings";

export interface ViewConfig {
  id: ViewId;
  label: string;
  icon: LucideIcon;
  /** null = enabled in Phase 1; number = target phase. */
  phase: number | null;
  purpose: string;
  bullets: string[];
}

export const VIEWS: ViewConfig[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    phase: null,
    purpose: "Command Center dashboard (live in Phase 1).",
    bullets: [
      "All metrics are computed from actually stored records.",
      "No hardcoded statistics, no decorative charts.",
    ],
  },
  {
    id: "changes",
    label: "Changes",
    icon: FileStack,
    phase: null,
    purpose: "Change register (read-only in Phase 1).",
    bullets: [
      "Every stored change with supplier, component, category and status.",
      "Creation form, document upload and version diff arrive in Phase 2-3.",
    ],
  },
  {
    id: "new-change",
    label: "New Change",
    icon: FilePlus2,
    phase: 2,
    purpose: "Create and validate change records (Phase 2).",
    bullets: [
      "Zod-validated change form with supplier and component identifiers.",
      "PDF upload with browser-side text extraction (Phase 3).",
    ],
  },
  {
    id: "impact",
    label: "Impact Analysis",
    icon: Waypoints,
    phase: 5,
    purpose: "Evidence-backed impact graph (Phase 5).",
    bullets: [
      "Interactive relationship graph built from stored impact nodes and edges.",
      "Direct vs possible relationships, each with explanation and evidence IDs.",
      "When no evidence exists, impact is shown as unknown — never invented.",
    ],
  },
  {
    id: "risk",
    label: "Risk Reports",
    icon: ShieldAlert,
    phase: 6,
    purpose: "Transparent risk reporting (Phase 6).",
    bullets: [
      "Configurable priority weights with a fully visible rationale.",
      "Confidence reported separately from priority.",
      "A heuristic priority score — never presented as a validated failure probability.",
    ],
  },
  {
    id: "actions",
    label: "Action Center",
    icon: ClipboardCheck,
    phase: 7,
    purpose: "Approval-gated review tasks (Phase 7).",
    bullets: [
      "Recommended Jira review tasks with suggested description and owner.",
      "Explicit human approval required before any write to Jira or Confluence.",
      "Every write operation is recorded in the audit trail.",
    ],
  },
  {
    id: "integrations",
    label: "Integrations",
    icon: PlugZap,
    phase: 4,
    purpose: "Jira + Confluence connections (Phase 4).",
    bullets: [
      "Authorized Forge APIs — no credentials ever reach the browser.",
      "Integrations are intentionally disabled in this sandbox harness.",
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    phase: 2,
    purpose: "Installation configuration (Phase 2+).",
    bullets: [
      "Risk weight configuration, data retention, reviewer defaults.",
    ],
  },
];

const PANEL_BG = "bg-[#0D1526]";
const LINE = "border-white/[0.06]";

export function AppSidebar({
  active,
  onSelect,
}: {
  active: ViewId;
  onSelect: (view: ViewId) => void;
}) {
  return (
    <aside
      className={`hidden w-60 shrink-0 flex-col border-r ${LINE} ${PANEL_BG} md:flex`}
    >
      <div className="flex items-center gap-2.5 px-4 py-4">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/90 text-sm font-bold text-white"
        >
          CR
        </span>
        <div>
          <p className="text-sm font-semibold leading-4 text-slate-200">
            ChangeRipple AI
          </p>
          <p className="text-[10px] leading-3.5 text-slate-500">
            Change Impact Intelligence
          </p>
        </div>
      </div>
      <nav aria-label="Primary" className="mt-2 flex-1 space-y-1 px-3">
        {VIEWS.map((item) => {
          const Icon = item.icon;
          const enabled = item.phase === null;
          if (enabled) {
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? "bg-blue-500/15 font-medium text-blue-200"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              disabled
              title={`Phase ${item.phase} scope — not implemented yet`}
              className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-600"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className={`border-t ${LINE} px-4 py-3`}>
        <p className="text-[11px] leading-4 text-slate-600">
          Local preview harness. Disabled items land in later phases —
          no placeholder data is shown for them.
        </p>
      </div>
    </aside>
  );
}

export function MobileNav({
  active,
  onSelect,
}: {
  active: ViewId;
  onSelect: (view: ViewId) => void;
}) {
  return (
    <nav
      aria-label="Primary (compact)"
      className={`flex gap-1 overflow-x-auto border-b ${LINE} ${PANEL_BG} px-3 py-2 md:hidden`}
    >
      {VIEWS.map((item) => {
        const enabled = item.phase === null;
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => enabled && onSelect(item.id)}
            disabled={!enabled}
            title={
              enabled ? item.label : `Phase ${item.phase} scope — not implemented yet`
            }
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400 ${
              isActive
                ? "bg-blue-500/15 font-medium text-blue-200"
                : enabled
                  ? "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  : "cursor-not-allowed text-slate-600"
            }`}
          >
            {item.label}
            {!enabled ? ` (P${item.phase})` : ""}
          </button>
        );
      })}
    </nav>
  );
}

export function AppHeader() {
  return (
    <header className={`border-b ${LINE} ${PANEL_BG} px-4 py-4 sm:px-6 lg:px-8`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-100">
              ChangeRipple AI
            </h1>
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-blue-300">
              Forge app · Phase 1
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            One change can affect everything. Know the impact before it happens.
          </p>
        </div>
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
          Sandbox preview — synthetic demo data
        </span>
      </div>
    </header>
  );
}

export function AppFooter() {
  return (
    <footer className={`mt-auto border-t ${LINE} ${PANEL_BG} px-4 py-3 sm:px-6 lg:px-8`}>
      <p className="text-[11px] leading-4 text-slate-600">
        ChangeRipple AI — Codegeist 2026 prototype (Phase 1) • Local preview
        harness of the Forge app • All dashboard numbers are computed from
        stored records; seeded rows are labeled SYNTHETIC_SEED.
      </p>
    </footer>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4">
      <p role="status" className="sr-only">
        Loading dashboard data
      </p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div
            key={index}
            className={`rounded-xl border ${LINE} bg-[#101828] p-4`}
          >
            <div className="h-3 w-28 rounded bg-white/10" />
            <div className="mt-4 h-8 w-16 rounded bg-white/10" />
            <div className="mt-3 h-2 w-36 rounded bg-white/5" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`rounded-xl border ${LINE} bg-[#101828] p-4 lg:col-span-2`}>
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="mt-6 h-[220px] rounded bg-white/5" />
        </div>
        <div className={`rounded-xl border ${LINE} bg-[#101828] p-4`}>
          <div className="h-3 w-28 rounded bg-white/10" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="h-9 w-full rounded-md bg-white/5" />
            ))}
          </div>
        </div>
      </div>
      <div className={`rounded-xl border ${LINE} bg-[#101828] p-4`}>
        <div className="h-3 w-36 rounded bg-white/10" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-10 w-full rounded-md bg-white/5" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-500/30 bg-red-500/10 p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-red-500/15 text-red-400"
        >
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-red-200">
            Dashboard data could not be loaded
          </h2>
          <p className="mt-1 break-words text-sm text-red-200/80">{message}</p>
          <p className="mt-2 text-xs leading-5 text-red-200/60">
            This dashboard renders live data only — no sample data is shown
            while the API is unavailable.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-[36px] items-center justify-center rounded-md border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-sm font-medium text-red-100 outline-none transition-colors hover:bg-red-500/30 focus-visible:ring-2 focus-visible:ring-red-400"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/[0.04] text-slate-500"
      >
        {icon}
      </span>
      <p className="text-sm font-medium text-slate-300">{title}</p>
      <p className="max-w-md text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

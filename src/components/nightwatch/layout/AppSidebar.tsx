"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Desktop Sidebar
// Brand block, primary navigation and system status card.
// Sub-components are exported so the mobile sheet navigation can
// reuse the exact same markup and active-state styling.
// ═══════════════════════════════════════════════════════════════

import { Eye } from "lucide-react";

import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import type { ViewKey } from "@/types/views";

import { NAV_ITEMS } from "./view-nav";

// ─── Brand block ────────────────────────────────────────────────

export function AppBrand() {
  return (
    <div className="flex items-center gap-3 border-b border-border/60 px-4 py-4">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#A855F7]/30 bg-[#A855F7]/15"
        aria-hidden="true"
      >
        <Eye className="h-5 w-5 text-[#c084fc]" />
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-widest text-white">
            NIGHTWATCH
          </span>
          <span className="rounded border border-[#A855F7]/30 bg-[#A855F7]/15 px-1 py-px font-mono text-[9px] font-semibold text-[#c084fc]">
            v2.0
          </span>
        </div>
        <span className="mt-0.5 truncate text-[9px] uppercase tracking-[0.3em] text-muted-foreground">
          Industrial Command
        </span>
      </div>
    </div>
  );
}

// ─── Navigation list (shared by sidebar + mobile sheet) ─────────

export function SidebarNavList({
  activeView,
  onNavigate,
}: {
  activeView: ViewKey;
  onNavigate: (v: ViewKey) => void;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
    >
      {NAV_ITEMS.map((item) => {
        const active = activeView === item.key;
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onNavigate(item.key)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[44px] w-full items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-left text-sm transition-colors duration-150",
              active
                ? "border-[#A855F7] bg-[#A855F7]/10 text-[#c084fc] shadow-[inset_0_0_18px_rgba(168,85,247,0.06)]"
                : "border-transparent text-muted-foreground hover:bg-[#1c1c2a] hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

// ─── System status card ─────────────────────────────────────────

export function SystemStatusCard() {
  const { equipment } = useApp();

  return (
    <div className="px-3 pb-4 pt-2">
      <div className="rounded-lg border border-border/60 bg-[#14141f] p-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
          </span>
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#22C55E]">
            SYSTEM ONLINE
          </span>
        </div>
        <p className="mt-2 text-[10px] uppercase tracking-wide text-muted-foreground">
          Local storage active
        </p>
        <p className="mt-1 font-mono text-[10px] tabular-nums text-muted-foreground">
          {equipment.length} UNITS MONITORED
        </p>
      </div>
    </div>
  );
}

// ─── Desktop sidebar ────────────────────────────────────────────

export function AppSidebar({
  activeView,
  onNavigate,
}: {
  activeView: ViewKey;
  onNavigate: (v: ViewKey) => void;
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border/60 bg-[#101019] lg:flex">
      <AppBrand />
      <SidebarNavList activeView={activeView} onNavigate={onNavigate} />
      <SystemStatusCard />
    </aside>
  );
}

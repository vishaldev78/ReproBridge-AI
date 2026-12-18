"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Application Shell
// Owns the active view state, the hydration boot screen, the
// desktop sidebar layout and the mobile sheet navigation.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

import { useApp } from "@/context/AppContext";
import type { ViewKey } from "@/types/views";

import { AnalyticsView } from "@/components/nightwatch/analytics/AnalyticsView";
import { DashboardView } from "@/components/nightwatch/dashboard/DashboardView";
import { EquipmentView } from "@/components/nightwatch/equipment/EquipmentView";
import { HandoverView } from "@/components/nightwatch/handover/HandoverView";
import { IncidentsView } from "@/components/nightwatch/incidents/IncidentsView";
import { IntelligenceView } from "@/components/nightwatch/intelligence/IntelligenceView";
import { MaintenanceView } from "@/components/nightwatch/maintenance/MaintenanceView";
import { SettingsView } from "@/components/nightwatch/settings/SettingsView";

import { AppHeader } from "./AppHeader";
import { AppBrand, AppSidebar, SidebarNavList, SystemStatusCard } from "./AppSidebar";
import { StatusFooter } from "./StatusFooter";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

// ─── Boot screen (shown until localStorage hydration completes) ─

function BootScreen() {
  return (
    <div className="nw-grid-bg flex min-h-screen flex-col items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-6">
        <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl border border-[#A855F7]/30 bg-[#A855F7]/15 shadow-[0_0_44px_rgba(168,85,247,0.28)]">
          <Eye className="h-8 w-8 text-[#c084fc]" aria-hidden="true" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <p className="nw-text-glow text-xl font-bold tracking-[0.4em] text-white">
            NIGHTWATCH
          </p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Initializing Command Center
          </p>
        </div>
        <div className="h-0.5 w-48 overflow-hidden rounded-full bg-[#A855F7]/20">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-[#A855F7]" />
        </div>
      </div>
    </div>
  );
}

// ─── Shell ──────────────────────────────────────────────────────

export function AppShell() {
  const { hydrated } = useApp();
  const [view, setView] = useState<ViewKey>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Reset scroll position whenever the active view changes.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const renderView = () => {
    switch (view) {
      case "dashboard":
        return <DashboardView onNavigate={setView} />;
      case "equipment":
        return <EquipmentView />;
      case "incidents":
        return <IncidentsView />;
      case "intelligence":
        return <IntelligenceView />;
      case "maintenance":
        return <MaintenanceView />;
      case "handover":
        return <HandoverView />;
      case "analytics":
        return <AnalyticsView />;
      case "settings":
        return <SettingsView />;
      default:
        return null;
    }
  };

  if (!hydrated) {
    return <BootScreen />;
  }

  return (
    <>
      <div className="nw-grid-bg nw-scanline flex min-h-screen bg-background">
        <AppSidebar activeView={view} onNavigate={setView} />

        <div className="flex min-h-screen w-full min-w-0 flex-1 flex-col lg:pl-0">
          <AppHeader
            view={view}
            onNavigate={setView}
            onOpenMobileNav={() => setMobileNavOpen(true)}
          />

          <main className="min-w-0 flex-1 px-4 py-5 md:px-6 md:py-6">
            <div key={view}>{renderView()}</div>
          </main>

          <StatusFooter />
        </div>
      </div>

      {/* ─── Mobile navigation sheet ──────────────────────────── */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="w-64 border-r border-border/60 bg-[#101019] p-0"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-full flex-col">
            <AppBrand />
            <SidebarNavList
              activeView={view}
              onNavigate={(v) => {
                setView(v);
                setMobileNavOpen(false);
              }}
            />
            <SystemStatusCard />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

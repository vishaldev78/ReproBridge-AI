"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Status Footer
// Version, storage notice, live operational counters and clock.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Activity, ShieldCheck } from "lucide-react";

import { useApp } from "@/context/AppContext";

const CLOCK_INTERVAL_MS = 30_000;

export function StatusFooter() {
  const { filteredEquipment, incidents, matchesLocation } = useApp();
  const [clock, setClock] = useState(() => new Date());

  // Refresh the clock every 30 seconds (low-frequency by design).
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), CLOCK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const units = filteredEquipment.length;

  const openCount = useMemo(
    () =>
      incidents.filter(
        (i) => i.status !== "resolved" && matchesLocation(i.equipmentId)
      ).length,
    [incidents, matchesLocation]
  );

  return (
    <footer className="mt-auto w-full border-t border-border/60 bg-[#101019]/80 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs text-muted-foreground">
        {/* Version */}
        <p className="font-mono tracking-wide">
          <span className="text-[#c084fc]">NIGHTWATCH</span> v2.0 — Industrial
          Intelligence Platform
        </p>

        {/* Storage notice */}
        <p className="hidden items-center gap-1.5 sm:flex">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Data stored locally in this browser
        </p>

        {/* Live counters + clock */}
        <div className="flex items-center gap-1.5">
          <Activity className="h-3 w-3" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            {units} units · {openCount} open incidents
          </span>
          <span aria-hidden="true">·</span>
          <time
            aria-label="System clock"
            dateTime={format(clock, "HH:mm")}
            className="font-mono tabular-nums"
          >
            {format(clock, "HH:mm")}
          </time>
        </div>
      </div>
    </footer>
  );
}

"use client";

// ═══════════════════════════════════════════════════════════════
// NIGHTWATCH 2.0 — Application Header
// Sticky command bar: view title, factory filter, date chip,
// critical-alert popover and operator identity.
// ═══════════════════════════════════════════════════════════════

import { useMemo, useState } from "react";
import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Factory,
  Menu,
  Siren,
  Wrench,
} from "lucide-react";

import { useApp } from "@/context/AppContext";
import { isMaintenanceOverdue } from "@/lib/maintenance-engine";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ViewKey } from "@/types/views";
import { VIEW_SUBTITLES, VIEW_TITLES } from "@/types/views";

// ─── Alert model ────────────────────────────────────────────────

type AlertRow = {
  kind: "critical_incident" | "high_incident" | "overdue_maintenance";
  id: string;
  message: string;
  at: string;
};

function relativeTime(iso: string): string {
  try {
    const d = parseISO(iso);
    return isValid(d)
      ? formatDistanceToNowStrict(d, { addSuffix: true })
      : "unknown";
  } catch {
    return "unknown";
  }
}

const ALERT_STYLES: Record<
  AlertRow["kind"],
  { icon: typeof Siren; className: string; view: ViewKey }
> = {
  critical_incident: { icon: Siren, className: "text-[#EF4444]", view: "incidents" },
  high_incident: { icon: AlertTriangle, className: "text-[#F97316]", view: "incidents" },
  overdue_maintenance: { icon: Wrench, className: "text-[#EF4444]", view: "maintenance" },
};

// ─── Header ─────────────────────────────────────────────────────

export function AppHeader({
  view,
  onNavigate,
  onOpenMobileNav,
}: {
  view: ViewKey;
  onNavigate: (v: ViewKey) => void;
  onOpenMobileNav: () => void;
}) {
  const {
    incidents,
    maintenance,
    selectedLocation,
    setSelectedLocation,
    locations,
    matchesLocation,
    equipmentName,
  } = useApp();

  const [alertsOpen, setAlertsOpen] = useState(false);

  // Open critical/high incidents + overdue maintenance, scoped to the
  // active factory filter, newest first.
  const alerts = useMemo<AlertRow[]>(() => {
    const incidentAlerts: AlertRow[] = incidents
      .filter(
        (i) =>
          i.status !== "resolved" &&
          (i.severity === "critical" || i.severity === "high") &&
          matchesLocation(i.equipmentId)
      )
      .map((i) => ({
        kind: i.severity === "critical" ? "critical_incident" : "high_incident",
        id: i.id,
        message: `${equipmentName(i.equipmentId)}: ${i.title}`,
        at: i.createdAt,
      }));

    const maintenanceAlerts: AlertRow[] = maintenance
      .filter((m) => isMaintenanceOverdue(m) && matchesLocation(m.equipmentId))
      .map((m) => ({
        kind: "overdue_maintenance",
        id: m.id,
        message: `${equipmentName(m.equipmentId)}: ${m.title} (overdue)`,
        at: m.dueDate,
      }));

    return [...incidentAlerts, ...maintenanceAlerts].sort((a, b) =>
      b.at.localeCompare(a.at)
    );
  }, [incidents, maintenance, matchesLocation, equipmentName]);

  const handleAlertNavigate = (target: ViewKey) => {
    setAlertsOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border/60 bg-[#101019]/90 px-4 backdrop-blur md:px-6">
      {/* ─── Left: mobile nav trigger + view title ─────────────── */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation"
          onClick={onOpenMobileNav}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight md:text-lg">
            {VIEW_TITLES[view]}
          </h1>
          <p className="hidden truncate text-xs text-muted-foreground md:block">
            {VIEW_SUBTITLES[view]}
          </p>
        </div>
      </div>

      {/* ─── Right: controls ───────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        {/* Factory selector */}
        <Select
          value={selectedLocation}
          onValueChange={setSelectedLocation}
        >
          <SelectTrigger
            aria-label="Factory location filter"
            className="w-[150px] border-border/60 bg-[#171722] text-xs md:w-[180px]"
          >
            <Factory className="h-3.5 w-3.5 text-[#c084fc]" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-border/60 bg-[#171722]">
            <SelectItem value="all">All Facilities</SelectItem>
            {locations.map((loc) => (
              <SelectItem key={loc} value={loc}>
                {loc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Current date */}
        <div className="hidden items-center gap-2 rounded-md border border-border/60 bg-[#14141f] px-2.5 py-1.5 text-xs text-muted-foreground md:flex">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          <time dateTime={format(new Date(), "yyyy-MM-dd")} className="font-mono tabular-nums">
            {format(new Date(), "EEE, MMM d yyyy")}
          </time>
        </div>

        {/* Critical alerts */}
        <Popover open={alertsOpen} onOpenChange={setAlertsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="Critical alerts"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-semibold tabular-nums text-white">
                  {alerts.length > 99 ? "99+" : alerts.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="max-h-80 w-80 overflow-y-auto rounded-lg border border-border/60 bg-[#171722] p-2"
          >
            <div className="flex items-center justify-between px-2 pb-2 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#c084fc]">
                Active Alerts
              </span>
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                {alerts.length}
              </span>
            </div>

            {alerts.length === 0 ? (
              <div className="flex items-center justify-center gap-2 px-2 py-6 text-xs text-muted-foreground">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#22C55E]"
                  aria-hidden="true"
                />
                No active alerts. Operation nominal.
              </div>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {alerts.map((alert) => {
                  const style = ALERT_STYLES[alert.kind];
                  const Icon = style.icon;
                  return (
                    <li key={`${alert.kind}-${alert.id}`}>
                      <button
                        type="button"
                        onClick={() => handleAlertNavigate(style.view)}
                        className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors hover:bg-[#20202d]"
                      >
                        <Icon
                          className={cn(
                            "mt-0.5 h-3.5 w-3.5 shrink-0",
                            style.className
                          )}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 leading-snug text-foreground/90">
                          {alert.message}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
                          {relativeTime(alert.at)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        {/* Operator identity */}
        <Avatar
          className="h-8 w-8 border border-[#A855F7]/30"
          aria-label="Operator profile"
        >
          <AvatarFallback className="bg-[#A855F7]/15 font-mono text-xs font-semibold text-[#c084fc]">
            OP
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
